import { ArrowUpRight } from "lucide-react";
import { LpBrand } from "@/components/site/lp-brand";
import { apiUrl } from "@/lib/api";

/** Footer สไตล์หน้าแรก (landing) — ใช้ให้ /book กลมกลืนกับ / */
export function LpFooter() {
  return (
    <footer className="lp-footer lp-wrap">
      <div>
        <a href={apiUrl("/")}>
          <LpBrand />
        </a>
        <p>PLAY. CONNECT. REPEAT.</p>
      </div>
      <div>
        <a href={apiUrl("/#courts")}>สนามของเรา</a>
        <a href={apiUrl("/#rates")}>ราคาและโปรโมชั่น</a>
        <a href={apiUrl("/#visit")}>การเดินทาง</a>
        <a href={apiUrl("/dashboard")}>แอดมิน</a>
        <a href={apiUrl("/book")}>
          ระบบจองสนาม <ArrowUpRight size={13} />
        </a>
      </div>
      <div className="lp-footer-note">
        เว็บไซต์ต้นแบบส่วนตัว
        <br />
        ระบบเบอร์โทรและการแนบสลิปเป็นโหมดทดลอง
        <br />
        ยังไม่เชื่อมต่อการชำระเงินจริง
      </div>
      <small>
        © 123 PICKLEBALL COURT · P19 AVENUE <span>GOOD GAMES. GREAT COMPANY.</span>
      </small>
    </footer>
  );
}
