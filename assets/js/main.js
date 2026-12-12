const menuBtn=document.querySelector('.menu-btn');
const nav=document.querySelector('.main-nav');
if(menuBtn&&nav){menuBtn.addEventListener('click',()=>{nav.classList.toggle('open');menuBtn.setAttribute('aria-expanded',nav.classList.contains('open'))});}
document.querySelectorAll('.main-nav a').forEach(a=>a.addEventListener('click',()=>nav?.classList.remove('open')));
const observer=new IntersectionObserver((entries)=>{entries.forEach(e=>{if(e.isIntersecting)e.target.classList.add('visible')})},{threshold:.08});
document.querySelectorAll('.reveal').forEach(el=>observer.observe(el));
const form=document.querySelector('#enquiry-form');
if(form){form.addEventListener('submit',(e)=>{e.preventDefault();const d=new FormData(form);const subject=encodeURIComponent('African GoGo website enquiry');const body=encodeURIComponent(`Name: ${d.get('name')}\nEmail: ${d.get('email')}\nPhone: ${d.get('phone')}\nInterest: ${d.get('interest')}\n\nMessage:\n${d.get('message')}`);window.location.href=`mailto:paola@africangogo.com?subject=${subject}&body=${body}`;});}
