import { GroupMenu } from "@/components/site/group-menu";
import { LoginGate } from "@/components/site/login-gate";
import { ProfileMenu } from "@/components/site/profile-menu";
import { AccountPanel } from "@/components/site/account-panel";
import { AccountActions } from "@/components/site/account-actions";

export const metadata = { title: "ข้อมูลผู้ใช้ — 123 Pickleball Court" };

/** /member/profile/user — รายละเอียดบัญชีผู้ใช้ + จัดการบัญชี (logout / login) */
export default function MemberUserPage() {
  return (
    <LoginGate>
      <GroupMenu />
      <ProfileMenu />
      <AccountPanel detailed />
      <AccountActions />
    </LoginGate>
  );
}
