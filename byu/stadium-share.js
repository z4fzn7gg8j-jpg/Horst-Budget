/* Host copies viewer/guest links on request. Never sends anything to another person. */
(function(){
'use strict';
function viewerURL(){return new URL('/byu/projector/',location.origin).href}
function mount(){
 const viewer=document.getElementById('copyViewerLink'), guest=document.getElementById('copyGuestLink');
 const status=document.getElementById('stadiumShareStatus'), field=document.getElementById('stadiumShareFallback');
 if(!viewer||!guest||!status||!field)return;
 async function copy(value,caption){
   field.hidden=true;field.value='';
   if(!value){status.textContent='No guest invitation yet. Check the Jumbotron connection; the viewer link still works.';return}
   try{
     await navigator.clipboard.writeText(value);status.textContent=caption+' copied.';
   }catch{
     field.value=value;field.hidden=false;field.focus();field.select();
     status.textContent='Select and copy the '+caption.toLowerCase()+' below.';
   }
 }
 viewer.addEventListener('click',()=>copy(viewerURL(),'Jumbotron link'));
 guest.addEventListener('click',()=>copy(window.ByuRelay?.guestInvite(),'Guest invitation'));
}
window.ByuStadiumShare={mount};
})();
