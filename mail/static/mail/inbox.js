// CSRF helper
function getCookie(name) {
  let cookieValue=null;
  if(document.cookie&&document.cookie!=='') {
    const cookies=document.cookie.split(';');
    for(let i=0;i<cookies.length;i++) {
      const cookie=cookies[i].trim();
      if(cookie.substring(0,name.length+1)===(name+'=')) {
        cookieValue=decodeURIComponent(cookie.substring(name.length+1));
        break;
      }
    }
  }
return cookieValue;
}
const csrftoken=getCookie('csrftoken');

document.addEventListener('DOMContentLoaded',function() {
  document.querySelector('#inbox').addEventListener('click',()=>load_mailbox('inbox'));
  document.querySelector('#sent').addEventListener('click',()=>load_mailbox('sent'));
  document.querySelector('#archived').addEventListener('click',()=>load_mailbox('archive'));
  document.querySelector('#compose').addEventListener('click',compose_email);
  document.querySelector('#compose-cancel').addEventListener('click',()=>load_mailbox('inbox'));
  document.querySelector('#compose-form').addEventListener('submit',send_email);
  load_mailbox('inbox');
});

function show_alert(message,type='success') {
  const alerts=document.querySelector('#alerts');
  alerts.innerHTML=`<div class="alert alert-${type} alert-dismissible fade show" role="alert">
    ${message}<button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button></div>`;
}

function compose_email() {
  document.querySelector('#compose-view').classList.remove('d-none');
  document.querySelector('#mailbox-view').innerHTML='';
  document.querySelector('#compose-recipients').value='';
  document.querySelector('#compose-subject').value='';
  document.querySelector('#compose-body').value='';
}

async function send_email(e) {
  e.preventDefault();
  const recipients=document.querySelector('#compose-recipients').value;
  const subject=document.querySelector('#compose-subject').value;
  const body=document.querySelector('#compose-body').value;
  const res=await fetch('/emails',{method:'POST',headers:{'Content-Type':'application/json','X-CSRFToken':csrftoken},body:JSON.stringify({recipients,subject,body})});
  const data=await res.json();
  if(!res.ok) {
    show_alert(data.error||'Failed to send email.','danger');
    return;
  }
  show_alert('Email sent.');
  load_mailbox('sent');
}

async function load_mailbox(box) {
  document.querySelector('#compose-view').classList.add('d-none');
  const container=document.querySelector('#mailbox-view');
  container.innerHTML=`<h3 class="mb-3 text-capitalize">${box}</h3>`;
  const res=await fetch(`/emails/${box}`); 
  const emails=await res.json();
  if(!Array.isArray(emails)||emails.length===0) {
    container.innerHTML+=`<p class="text-muted">No emails.</p>`;
    return;
  }
  emails.forEach(email=>{
    const card=document.createElement('div');
    card.className=`card mail-item mb-2 ${email.read?'':'unread'}`;
    card.innerHTML=`<div class="card-body d-flex justify-content-between align-items-center">
      <div><div class="fw-bold">${box==='sent'?email.recipients.join(', '):email.sender}</div>
      <div class="small text-muted">${email.timestamp}</div></div>
      <div class="ms-3 flex-grow-1 ps-3 text-truncate">${email.subject||'(no subject)'}</div>
      <button class="btn btn-sm btn-outline-secondary ms-3">Open</button></div>`;
    card.querySelector('button').addEventListener('click',()=>view_email(email.id,box));
    container.appendChild(card);
  });
}

async function view_email(id,box) {
  const container=document.querySelector('#mailbox-view');
  const res=await fetch(`/emails/id/${id}`); const email=await res.json();
  if(!email||email.error) {
    show_alert('Not found.','danger');
    return;
  }
  if(!email.read) {
    fetch(`/emails/id/${id}`,{method:'PUT',headers:{'X-CSRFToken':csrftoken,'Content-Type':'application/json'},body:JSON.stringify({read:true})});
  }
  container.innerHTML=`<div class="card p-3">
    <div class="d-flex justify-content-between align-items-center">
      <div><div><strong>From:</strong> ${email.sender}</div>
      <div><strong>To:</strong> ${email.recipients.join(', ')}</div>
      <div><strong>Time:</strong> ${email.timestamp}</div></div>
      <div class="d-flex gap-2">${box!=='sent'?`<button id="toggle-archive" class="btn btn-outline-secondary"></button>`:''}
      <button id="reply" class="btn btn-primary">Reply</button></div>
    </div><hr/><h5>${email.subject||'(no subject)'}</h5>
    <pre class="mt-2" style="white-space: pre-wrap;">${email.body}</pre></div>`;
  if(box!=='sent') {
    const btn=document.getElementById('toggle-archive');
    btn.textContent=email.archived?'Unarchive':'Archive';
    btn.onclick=async()=>{await fetch(`/emails/id/${id}`,{method:'PUT',headers:{'X-CSRFToken':csrftoken,'Content-Type':'application/json'},body:JSON.stringify({archived:!email.archived})});
    show_alert(email.archived?'Unarchived.':'Archived.');
    load_mailbox('inbox');
  };
}
  document.getElementById('reply').onclick=()=> {
    compose_email();
    document.querySelector('#compose-recipients').value=email.sender;
    let subject=email.subject||'';
    if(!/^Re: /.test(subject)) subject='Re: '+subject;
    document.querySelector('#compose-subject').value=subject;
    const header=`\n\nOn ${email.timestamp}, ${email.sender} wrote:\n`;document.querySelector('#compose-body').value=header+email.body;
  };
}
