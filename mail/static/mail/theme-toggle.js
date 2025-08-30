// Persist theme in localStorage
const htmlEl=document.documentElement;
const stored=localStorage.getItem('theme')||'light';
htmlEl.setAttribute('data-bs-theme',stored);
const btn=document.getElementById('themeToggle');
if(btn) {
        btn.addEventListener('click',()=>{const next=htmlEl.getAttribute('data-bs-theme')==='light'?'dark':'light';
        htmlEl.setAttribute('data-bs-theme',next);
        localStorage.setItem('theme',next);
    });
}
