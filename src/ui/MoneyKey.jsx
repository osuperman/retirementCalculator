export function MoneyKey() {
  return <details className="money-key print:hidden">
    <summary>What do the number colors mean?</summary>
    <ul>
      <li data-money="in">Income and deposits</li>
      <li data-money="out">Spending and taxes</li>
      <li data-money="transfer">Withdrawals and transfers</li>
      <li data-money="gap">Uncovered costs</li>
    </ul>
    <p>A Roth conversion moves money between your accounts. We show it in blue and any tax you pay in rust. Balances stay neutral.</p>
  </details>;
}
