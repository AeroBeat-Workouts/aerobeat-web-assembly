// 2D emulated Quest 3 for the latest review pages: IWER runtime + DevUI (mouse/keyboard look & controllers).
import { XRDevice, metaQuest3 } from 'iwer';
import { DevUI } from '@iwer/devui';
const device = new XRDevice(metaQuest3);
device.installRuntime({ forceInstall: true });
device.installDevUI(DevUI);
window.__xrDevice = device;
