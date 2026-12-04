import { GroupMenu } from "@/components/site/group-menu";
import { LoginGate } from "@/components/site/login-gate";
import { ProfileMenu } from "@/components/site/profile-menu";
import { TopupHistory } from "@/components/site/topup-history";
import { TopupRequest } from "@/components/site/topup-request";

export const metadata = { title: "กระเป๋าเงิน — 123 Pickleball Court" };

/** /member/profile/wallet — แจ้งเติมเงิน + ยอดคงเหลือ + ประวัติเติมเงิน */
export default function MemberWalletPage() {
  return (
    <LoginGate>
      <GroupMenu />
      <ProfileMenu />
      <TopupRequest />
      <TopupHistory />
    </LoginGate>
  );
}
