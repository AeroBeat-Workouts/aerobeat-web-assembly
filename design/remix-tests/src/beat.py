# Beat drive + timbre copy vs reference. Usage: python beat.py ref.wav bpm f1 [...]
import sys, os, numpy as np, librosa
SR=22050; R,_=librosa.load(sys.argv[1],sr=SR); MR=librosa.feature.mfcc(y=R,sr=SR,n_mfcc=20)[1:]; bpm=float(sys.argv[2])
for f in sys.argv[3:]:
    y,_=librosa.load(f,sr=SR); M=librosa.feature.mfcc(y=y,sr=SR,n_mfcc=20)[1:]; n=min(M.shape[1],MR.shape[1])
    a,b=M[:,:n],MR[:,:n]; tc=np.mean(np.sum(a*b,0)/(np.linalg.norm(a,axis=0)*np.linalg.norm(b,axis=0)+1e-9))
    o=librosa.onset.onset_strength(y=y,sr=SR); ac=librosa.autocorrelate(o,max_size=200); lag=int(round(60/bpm*SR/512))
    S=np.abs(librosa.stft(y)); fr=librosa.fft_frequencies(sr=SR); sub=S[(fr>30)&(fr<120)].sum()/S.sum()
    print(f"BEAT {os.path.basename(f):26s} pulse={ac[lag]/ac[0]:.2f} sub={sub:.3f} timbre_copy={tc:.2f}",flush=True)
