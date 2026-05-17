import { Link } from 'react-router-dom'

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col items-center justify-center p-6">
      <div className="w-full rounded-2xl border border-slate-200 bg-white p-12 shadow-sm text-center">
        <h1 className="text-4xl font-semibold tracking-tight text-slate-900">
          PropPilot
        </h1>
        <p className="mt-3 text-lg text-slate-600">
          Mini inbox for real estate agencies
        </p>

        <div className="mt-8 space-y-3">
          <Link
            to="/login"
            className="block rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700"
          >
            Agent Login
          </Link>

          <div className="text-sm text-slate-500">
            Or open a public contact form:
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Link
              to="/c/alpha-imoveis"
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Alpha Imoveis
            </Link>
            <Link
              to="/c/bravo-realty"
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Bravo Realty
            </Link>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-200 pt-6 text-left">
          <h2 className="font-semibold text-slate-900">Demo Accounts</h2>
          <ul className="mt-3 space-y-2 text-xs text-slate-600">
            <li>
              <code className="bg-slate-100 px-2 py-1 rounded">
                user1@alpha.local
              </code>
              {' / '}
              <code className="bg-slate-100 px-2 py-1 rounded">user1</code>
            </li>
            <li>
              <code className="bg-slate-100 px-2 py-1 rounded">
                user2@bravo.local
              </code>
              {' / '}
              <code className="bg-slate-100 px-2 py-1 rounded">user2</code>
            </li>
          </ul>
        </div>
      </div>
    </main>
  )
}
