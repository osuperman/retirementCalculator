import { Component } from 'react';
import { browserStorage, STORE_KEY } from './scenarioStore.js';

export default class PlannerErrorBoundary extends Component {
  state = {failed:false,notice:''};
  static getDerivedStateFromError() { return {failed:true}; }
  async download() {
    try {
      const raw = await browserStorage().getItem(STORE_KEY);
      if (!raw) throw Error();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([raw],{type:'application/json'}));
      link.download='retirement-planner-recovery.json';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    } catch {
      this.setState({notice:'We couldn’t read the plan saved in this browser.'});
    }
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return <main className="planner-error space-y-3">
      <h1 className="text-2xl font-semibold">We couldn’t display your plan</h1>
      <p>Reloading will clear unsaved edits. Before you reload, download a recovery copy of your saved plans. Keep the file private because it contains your financial details.</p>
      <button className="text-action mr-4" onClick={()=>this.download()}>Download recovery copy</button>
      <button className="text-action" onClick={()=>window.location.reload()}>Reload planner</button>
      <p role="alert" className="notice" data-level="problem">{this.state.notice}</p>
    </main>;
  }
}
