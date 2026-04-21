'use client'

import { useCallback, useEffect, useState } from 'react'
import { ReclaimProofRequest, type Proof } from '@reclaimprotocol/js-sdk'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:5001'
const VERIFICATION_TYPE = 'razorpay'

interface RequestVerificationResponse {
  token: string
  type: string
  reclaimRequestJson: string
}

interface VerifyResponse {
  eligible: boolean
  details: Record<string, string>[] | null
}

async function requestVerification(type: string): Promise<RequestVerificationResponse> {
  const res = await fetch(`${BACKEND_URL}/request-verification?type=${encodeURIComponent(type)}`)
  if (!res.ok) throw new Error(`Failed to request verification: ${res.status}`)
  return (await res.json()) as RequestVerificationResponse
}

async function submitVerification(
  token: string,
  type: string,
  proofs: Proof | Proof[],
): Promise<VerifyResponse> {
  const res = await fetch(`${BACKEND_URL}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, type, data: { proofs } }),
  })
  if (!res.ok) throw new Error(`Failed to submit verification: ${res.status}`)
  return (await res.json()) as VerifyResponse
}

export default function Home() {
  const [session, setSession] = useState<RequestVerificationResponse | null>(null)
  const [requesting, setRequesting] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [result, setResult] = useState<VerifyResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const requestToken = useCallback(async () => {
    setRequesting(true)
    setError(null)
    setSession(null)
    setResult(null)
    try {
      const res = await requestVerification(VERIFICATION_TYPE)
      setSession(res)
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
    if (!session) return
    setVerifying(true)
    setError(null)
    setResult(null)
    try {
      const proofRequest = await ReclaimProofRequest.fromJsonString(session.reclaimRequestJson)
      await proofRequest.triggerReclaimFlow()
      await proofRequest.startSession({
        onSuccess: (proofs) => {
          if (!proofs || (Array.isArray(proofs) && proofs.length === 0)) {
            setError('No proof was returned from the Reclaim flow.')
            setVerifying(false)
            return
          }
          void submitVerification(session.token, session.type, proofs)
            .then((res) => setResult(res))
            .catch((e) => setError(e instanceof Error ? e.message : String(e)))
            .finally(() => setVerifying(false))
        },
        onError: (err) => {
          setError(err.message)
          setVerifying(false)
        },
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setVerifying(false)
    }
  }, [session])

  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex w-full max-w-xl flex-col gap-8 px-8 py-16">
        <h1 className="text-2xl font-semibold tracking-tight text-black dark:text-zinc-50">
          Razorpay Payroll Verification
        </h1>

        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {requesting
            ? 'Requesting a Reclaim verification session from the server…'
            : session
              ? 'Start the verification to prove your Razorpay employee details via Reclaim Protocol.'
              : 'Unable to obtain a verification session.'}
        </p>

        {session && (
          <section className="flex flex-col gap-2">
            <span className="text-sm text-zinc-500 dark:text-zinc-400">Session token</span>
            <code className="truncate rounded-md bg-zinc-100 px-3 py-2 font-mono text-sm text-black dark:bg-zinc-900 dark:text-zinc-50">
              {session.token}
            </code>
          </section>
        )}

        {result && (
          <section className="flex flex-col gap-3">
            <p
              className={`rounded-md px-4 py-3 text-lg font-semibold ${
                result.eligible
                  ? 'bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200'
                  : 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200'
              }`}
            >
              {result.eligible ? 'Verified with Razorpay' : 'Verification failed'}
            </p>

            {result.eligible && result.details && result.details.length > 0 && (
              <div className="flex flex-col gap-3">
                {result.details.map((detail, idx) => (
                  <dl
                    key={idx}
                    className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-2 rounded-md bg-zinc-100 px-4 py-3 text-sm dark:bg-zinc-900"
                  >
                    {Object.entries(detail).map(([key, value]) => (
                      <div key={key} className="contents">
                        <dt className="font-medium text-zinc-500 dark:text-zinc-400">{key}</dt>
                        <dd className="break-words font-mono text-black dark:text-zinc-50">
                          {value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                ))}
              </div>
            )}
          </section>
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
            disabled={!session || verifying || requesting}
            className="h-11 rounded-full bg-black px-5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
          >
            {verifying ? 'Waiting for proof…' : 'Start Verification'}
          </button>
        </div>
      </main>
    </div>
  )
}
