import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";

// Placeholder rows — replaced by API data when connected
const DEMO_RECORDS = [
  { id: "1", name: "Studio Move Pilates", email: "contato@studiomove.com.br", lead_status: "qualified",  last_contact: "2026-04-08" },
  { id: "2", name: "Café Origem",         email: null,                        lead_status: "contacted",  last_contact: "2026-04-05" },
  { id: "3", name: "YogaLab SP",          email: "yoga@yogalabsp.com.br",    lead_status: "new",        last_contact: null },
  { id: "4", name: "Wellness Club",       email: "hello@wellnessclub.com",   lead_status: "replied",    last_contact: "2026-04-09" },
  { id: "5", name: "Natura Store",        email: null,                        lead_status: "closed",     last_contact: "2026-03-20" },
];

const STATUS_OPTIONS = ["new", "contacted", "replied", "qualified", "closed"];

export default function CRM() {
  return (
    <div>
      <div className="flex items-end justify-between mb-8">
        <div>
          <h1 className="font-display text-3xl font-light tracking-wide text-we-black mb-1">
            CRM
          </h1>
          <p className="font-sans text-sm text-we-gray tracking-wide">
            {DEMO_RECORDS.length} leads in pipeline.
          </p>
        </div>

        {/* Filter by status */}
        <select className="select w-44">
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
          ))}
        </select>
      </div>

      <div className="card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="table-header px-5 py-3 text-left">Lead</th>
              <th className="table-header px-5 py-3 text-left">Email</th>
              <th className="table-header px-5 py-3 text-left">Status</th>
              <th className="table-header px-5 py-3 text-left">Last contact</th>
              <th className="table-header px-5 py-3 text-left"></th>
            </tr>
          </thead>
          <tbody>
            {DEMO_RECORDS.map((record) => (
              <tr key={record.id} className="table-row">
                <td className="px-5 py-3.5 font-medium text-we-black">{record.name}</td>
                <td className="px-5 py-3.5 text-we-gray">
                  {record.email ?? <span className="text-we-mid-gray">—</span>}
                </td>
                <td className="px-5 py-3.5">
                  <Badge status={record.lead_status} />
                </td>
                <td className="px-5 py-3.5 text-we-gray">
                  {record.last_contact ?? <span className="text-we-mid-gray">—</span>}
                </td>
                <td className="px-5 py-3.5 text-right">
                  <Button variant="ghost" className="text-xs px-3 py-1.5">
                    Send email
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
