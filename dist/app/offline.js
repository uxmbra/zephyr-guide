// Offline copy: after the first visit sw.js keeps the guide on the device, so it still opens with no connection.
// The first time that is ready the visitor is told once; a small "Offline" note shows whenever the connection is down.
import {$} from './state.js';
import {toast} from './ui.js';
const OFFLINE_KEY='zephyr-offline-ready';
const offlineNote=()=>{$('#offline-note').hidden=navigator.onLine!==false;};
addEventListener('online',offlineNote);
addEventListener('offline',offlineNote);
offlineNote();
export async function saveOffline(){
  if(!('serviceWorker' in navigator))return;
  try{
    await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;
    if(localStorage.getItem(OFFLINE_KEY))return;
    localStorage.setItem(OFFLINE_KEY,'1');
    // Wait for any message already on screen to finish before adding this one.
    setTimeout(()=>toast('Saved on this device. The guide now opens with no connection.'),$('#toast').hidden?0:5200);
  }catch{}
}
