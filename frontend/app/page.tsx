'use client'

import { useCallback, useEffect, useState } from 'react'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:5001'
const VERIFICATION_TYPE = 'employment'

interface RequestVerificationResponse {
  token: string
  type: string
}

async function requestVerification(type: string): Promise<RequestVerificationResponse> {
  const res = await fetch(`${BACKEND_URL}/request-verification?type=${encodeURIComponent(type)}`)
  if (!res.ok) throw new Error(`Failed to request verification: ${res.status}`)
  return (await res.json()) as RequestVerificationResponse
}

async function submitVerification(
  token: string,
  type: string,
  data: Record<string, unknown>,
): Promise<boolean> {
  const res = await fetch(`${BACKEND_URL}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, type, data }),
  })
  if (!res.ok) throw new Error(`Failed to submit verification: ${res.status}`)
  const body = (await res.json()) as { eligible: boolean }
  return body.eligible
}

function generateStubVerificationData(): Record<string, unknown> {
  const employers = ['Acme Corp', 'Globex', 'Initech', 'Umbrella', 'Stark Industries']
  const titles = ['Engineer', 'Manager', 'Analyst', 'Designer']
  return {
    employer: employers[Math.floor(Math.random() * employers.length)],
    title: titles[Math.floor(Math.random() * titles.length)],
    annualSalary: 50_000 + Math.floor(Math.random() * 150_000),
    tenureYears: Math.floor(Math.random() * 15),
  }
}

export default function Home() {
  const [token, setToken] = useState<string | null>(null)
  const [requesting, setRequesting] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [eligible, setEligible] = useState<boolean | null>(null)
  const [error, setError] = useState<string | null>(null)

  const requestToken = useCallback(async () => {
    setRequesting(true)
    setError(null)
    setToken(null)
    setEligible(null)
    try {
      const res = await requestVerification(VERIFICATION_TYPE)
      setToken(res.token)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setRequesting(false)
    }
  }, [])

  useEffect(() => {
    void requestToken()
  }, [requestToken])

  const onStartVerification = useCallback(async () => {
    if (!token) return
    setSubmitting(true)
    setError(null)
    try {
      const result = await submitVerification(
        token,
        VERIFICATION_TYPE,
        generateStubVerificationData(),
      )
      setEligible(result)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setSubmitting(false)
    }
  }, [token])

  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex w-full max-w-xl flex-col gap-8 px-8 py-16">
        <h1 className="text-2xl font-semibold tracking-tight text-black dark:text-zinc-50">
          Employment Verification
        </h1>

        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {requesting
            ? 'Requesting employment verification from the server…'
            : token
              ? 'Received a verification token from the server. Start the verification to submit your details.'
              : 'Unable to obtain a verification token.'}
        </p>

        {token && (
          <section className="flex flex-col gap-2">
            <span className="text-sm text-zinc-500 dark:text-zinc-400">Verification token</span>
            <code className="truncate rounded-md bg-zinc-100 px-3 py-2 font-mono text-sm text-black dark:bg-zinc-900 dark:text-zinc-50">
              {token}
            </code>
          </section>
        )}

        {eligible !== null && (
          <p
            className={`rounded-md px-4 py-3 text-lg font-semibold ${
              eligible
                ? 'bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200'
                : 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200'
            }`}
          >
            {eligible ? 'You are eligible' : 'You are not eligible'}
          </p>
        )}

        {error && (
          <p className="rounded-md bg-red-100 px-3 py-2 font-mono text-sm text-red-900 dark:bg-red-950 dark:text-red-200">
            {error}
          </p>
        )}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onStartVerification}
            disabled={!token || submitting || requesting}
            className="h-11 rounded-full bg-black px-5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
          >
            {submitting ? 'Verifying…' : 'Start Verification'}
          </button>
        </div>
      </main>
    </div>
  )
}
