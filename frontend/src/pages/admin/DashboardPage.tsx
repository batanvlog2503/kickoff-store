// Trang quản trị
import { Icon } from '../../components/common/Icon.tsx'
import { products } from '../../mocks/products.ts'

export function DashboardPage() {
  return (
    <main className="admin-page">
      <aside className="admin-nav">
        <div className="logo light">
          <i>K</i>
          <span>
            KICKOFF
            <br />
            ADMIN
          </span>
        </div>
        {[
          ["chart", "Overview"],
          ["box", "Products"],
          ["bag", "Orders"],
          ["user", "Customers"],
          ["heart", "Promotions"],
        ].map(([icon, label], i) => (
          <button key={label} className={i === 0 ? "active" : ""}>
            <Icon name={icon} />
            {label}
          </button>
        ))}
      </aside>
      <div className="dashboard">
        <header>
          <div>
            <span>MONDAY, 28 APRIL</span>
            <h1>STORE OVERVIEW</h1>
          </div>
          <div className="admin-user">NK</div>
        </header>
        <div className="metrics">
          <div>
            <span>TOTAL REVENUE</span>
            <b>$48,280</b>
            <small>↑ 12.4% THIS MONTH</small>
          </div>
          <div>
            <span>ORDERS</span>
            <b>384</b>
            <small>↑ 8.2% THIS MONTH</small>
          </div>
          <div>
            <span>AVERAGE ORDER</span>
            <b>$125.70</b>
            <small>↑ 3.1% THIS MONTH</small>
          </div>
          <div>
            <span>LOW STOCK</span>
            <b>08</b>
            <small className="warning">NEEDS ATTENTION</small>
          </div>
        </div>
        <div className="admin-grid">
          <section className="chart-box">
            <div>
              <h2>REVENUE</h2>
              <button>LAST 7 DAYS⌄</button>
            </div>
            <div className="bars">
              {[42, 62, 48, 80, 67, 93, 76].map((h, i) => (
                <div key={i}>
                  <i style={{ height: `${h}%` }} />
                  <span>{["M", "T", "W", "T", "F", "S", "S"][i]}</span>
                </div>
              ))}
            </div>
          </section>
          <section className="top-products">
            <h2>TOP PRODUCTS</h2>
            {products.slice(0, 4).map((p, i) => (
              <div key={p.id}>
                <b>0{i + 1}</b>
                <img src={p.image} />
                <span>
                  {p.name}
                  <small>{18 - i * 3} SOLD</small>
                </span>
                <strong>${p.price * (18 - i * 3)}</strong>
              </div>
            ))}
          </section>
        </div>
      </div>
    </main>
  );
}
