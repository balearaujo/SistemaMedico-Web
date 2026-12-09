import { Outlet } from "react-router-dom";
import { Footer } from "../components/organisms/Footer";
import { Navbar } from "../components/organisms/Navbar";
import { Sidebar } from "../components/organisms/Sidebar";
import styles from "./DashboardLayout.module.css";

export default function DashboardLayout() {
  return (
    <div className={styles.layout}>
      <a className="skip-link" href="#contenido-principal">
        Saltar al contenido principal
      </a>
      <Navbar />
      <div className={styles.body}>
        <Sidebar />
        <div className={styles.content}>
          <main id="contenido-principal" className={styles.main}>
            <Outlet />
          </main>
          <Footer />
        </div>
      </div>
    </div>
  );
}
