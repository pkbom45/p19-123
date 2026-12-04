import QRCode from "qrcode";

/**
 * สร้าง QR Code (data URL) สำหรับอ้างอิงการจอง — ใช้แสดงใน <img src>
 * พอร์ตจาก p19-arena (ตัดฟังก์ชัน PromptPay ออก)
 */
export async function generateBookingQR(text: string): Promise<string> {
  return QRCode.toDataURL(text, {
    errorCorrectionLevel: "M",
    width: 280,
    margin: 1,
    color: { dark: "#000000", light: "#ffffff" },
  });
}
