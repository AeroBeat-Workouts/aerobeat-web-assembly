"""Pilot shim: the FlashAttention-2 functions TRELLIS.2 calls, implemented with torch SDPA.
The container ships only FA4 (flash_attn.cute, no FA2 API); building FA2 for sm_121 was out of scope.
Layouts follow FA2: dense [B, L, (3|2,) H, C]; varlen [T, (3|2,) H, C] with cu_seqlens."""
import torch
import torch.nn.functional as F

def _sdpa(q, k, v, mask=None):  # q,k,v: [B, L, H, C]
    o = F.scaled_dot_product_attention(q.transpose(1, 2), k.transpose(1, 2), v.transpose(1, 2), attn_mask=mask)
    return o.transpose(1, 2)

def flash_attn_func(q, k, v, *a, **kw): return _sdpa(q, k, v)
def flash_attn_kvpacked_func(q, kv, *a, **kw): return _sdpa(q, kv[:, :, 0], kv[:, :, 1])
def flash_attn_qkvpacked_func(qkv, *a, **kw): return _sdpa(qkv[:, :, 0], qkv[:, :, 1], qkv[:, :, 2])

def _pad(x, cu):
    """[T, H, C] + cu_seqlens -> padded [N, Lmax, H, C], key-padding validity [N, Lmax], lengths."""
    lens = (cu[1:] - cu[:-1]).long(); n = lens.numel(); L = int(lens.max())
    pos = torch.arange(L, device=x.device)
    valid = pos[None, :] < lens[:, None]
    out = x.new_zeros((n, L) + tuple(x.shape[1:]))
    out[valid] = x
    return out, valid, lens

def flash_attn_varlen_func(q, k, v, cu_seqlens_q, cu_seqlens_k, max_seqlen_q=None, max_seqlen_k=None, *a, **kw):
    cq, ck = cu_seqlens_q.to(q.device), cu_seqlens_k.to(q.device)
    if cq.numel() == 2 and ck.numel() == 2:   # single sequence: no padding needed
        return _sdpa(q[None], k[None], v[None])[0]
    qp, qvalid, _ = _pad(q, cq); kp, kvalid, _ = _pad(k, ck); vp, _, _ = _pad(v, ck)
    mask = None
    if not bool(kvalid.all()):
        mask = kvalid[:, None, None, :]        # [N, 1, 1, Lk] broadcast over heads and queries
    o = _sdpa(qp, kp, vp, mask)
    return o[qvalid]

def flash_attn_varlen_kvpacked_func(q, kv, cu_seqlens_q, cu_seqlens_k, max_seqlen_q=None, max_seqlen_k=None, *a, **kw):
    return flash_attn_varlen_func(q, kv[:, 0], kv[:, 1], cu_seqlens_q, cu_seqlens_k)

def flash_attn_varlen_qkvpacked_func(qkv, cu_seqlens, max_seqlen=None, *a, **kw):
    return flash_attn_varlen_func(qkv[:, 0], qkv[:, 1], qkv[:, 2], cu_seqlens, cu_seqlens)
