'use strict';
const by=id=>document.getElementById(id);
const track=action=>{try{window.goatcounter?.count?.({path:'cs-hr-'+action,title:'cs-hr-'+action,event:true})}catch{}};
const label=id=>by(id).selectedOptions[0].textContent;
function refresh(){
 const output=by('result');output.replaceChildren();
 let spec='';
 const tasks=['Confirm the last working day, open tasks, new owners and handover meeting.','Agree how equipment will be returned, record receipt and coordinate access removal with IT.','Request an itemized statement of wages, reimbursements and deductions. Record the expected payment date and a contact for discrepancies.','Ask HR to confirm whether gratuity applies and how the calculation will be communicated.','Confirm the PF contact and how to report missing or incorrect records.','Agree how to receive payslips, a relieving letter and any other required documents after access ends.'];
 const items=[...document.querySelectorAll('fieldset input:checked')];
 for(const item of items){
 const li=document.createElement('li');li.textContent=tasks[Number(item.value)];
 const line=document.createElement('small');line.textContent='Owner __________   Due __________   Done □';li.append(line);output.append(li);}
 if(items.length)spec='Topics: '+items.map(x=>x.parentNode.textContent.trim()).join(', ');
 else output.textContent='Select at least one topic.';
 by('print').disabled=!spec;by('request').hidden=!spec;by('invalid').hidden=!!spec;
 const brief='Hello AtkaPaisa, please send pricing, scope and timing for the Branded HR resource page pilot.'+'\n'+spec+'\nTeam size: '+label('volume');
 by('brief').value=spec?brief:'';
 by('email').href='mailto:contact@visaphotobooth.com?subject='+encodeURIComponent('AtkaPaisa | Branded HR resource page')+'&body='+encodeURIComponent(brief);
 by('msg').textContent='';
}
document.addEventListener('input',refresh);
by('print').onclick=()=>{track('print-intent');window.print()};
by('email').onclick=()=>track('email-open');
by('copy').onclick=async()=>{try{await navigator.clipboard.writeText(by('brief').value);by('msg').textContent='Copied. Paste into your email app.';track('brief-copied')}catch{by('brief').select();by('msg').textContent='Copy the selected text manually.'}};
refresh();
for(const btn of document.querySelectorAll('[data-copy]'))btn.onclick=async()=>{const el=by(btn.dataset.copy);try{await navigator.clipboard.writeText(el.value);by('copied').textContent='Copied.';track('share-'+el.id)}catch{el.select();by('copied').textContent='Copy the selected text.'}};
