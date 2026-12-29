import { requireAuthorizedPage } from "@/modules/auth/page";
import { RecurringSettings } from "@/components/recurring-settings";
export default async function RecurringPage() { await requireAuthorizedPage(); return <RecurringSettings />; }
