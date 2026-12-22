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
      this.setState({notice:'Could not read a saved plan in this browser.'});
    }
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return <main className="m-8 max-w-xl space-y-3">
      <h1 className="text-2xl font-semibold">The planner could not display this scenario</h1>
      <p>Download a recovery copy of saved plans before reloading. It includes financial details. Keep it private. Reloading discards unsaved edits.</p>
      <button className="mr-4 underline" onClick={()=>this.download()}>Download recovery copy</button>
      <button className="underline" onClick={()=>window.location.reload()}>Reload planner</button>
      <p role="alert">{this.state.notice}</p>
    </main>;
  }
}
