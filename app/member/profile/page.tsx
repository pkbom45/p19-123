import { GroupMenu } from "@/components/site/group-menu";
import { LoginGate } from "@/components/site/login-gate";
import { ProfileMenu } from "@/components/site/profile-menu";
import { AccountPanel } from "@/components/site/account-panel";

export const metadata = { title: "โปรไฟล์ — 123 Pickleball Court" };

/** /member/profile — โปรไฟล์ (แท็บแรกของเมนูย่อย) */
export default function MemberProfilePage() {
  return (
    <LoginGate>
      <GroupMenu />
      <ProfileMenu />
      <AccountPanel />
    </LoginGate>
  );
}
