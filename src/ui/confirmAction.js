// Render inside the planner so confirmations use the same type, colors and
// keyboard behavior as the other plan dialogs. Escape always cancels.
export function confirmAction(message, label='Continue') {
  return new Promise(resolve=>{
    const dialog=document.createElement('dialog');
    dialog.className='workspace-dialog save-question';
    dialog.setAttribute('aria-label','Confirm change');
    const detail=document.createElement('p');
    detail.id='planner-confirm-detail';
    dialog.setAttribute('aria-describedby',detail.id);
    detail.textContent=message;
    detail.style.whiteSpace='pre-line';
    const actions=document.createElement('div');
    actions.className='dialog-actions';
    for (const [text,value] of [['Cancel','cancel'],[label,'accept']]) {
      const button=document.createElement('button');
      button.type='button';
      button.textContent=text;
      if (value==='accept') button.className='primary-action';
      button.onclick=()=>dialog.close(value);
      actions.append(button);
    }
    dialog.append(detail,actions);
    dialog.onclose=()=>{
      dialog.remove();
      resolve(dialog.returnValue==='accept');
    };
    (document.querySelector('.planner-app')??document.body).append(dialog);
    dialog.showModal();
    actions.firstElementChild.focus();
  });
}
