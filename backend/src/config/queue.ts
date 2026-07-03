import { env } from './env.js'

interface QueueJob {
  data: Record<string, unknown>
  opts?: { attempts?: number; backoff?: { type: string; delay: number } }
}

type Processor = (job: { data: Record<string, unknown> }) => Promise<void>

const DISABLED_QUEUE_WARNING = 'Redis unavailable — using in-memory queue'

async function isRedisAvailable(): Promise<boolean> {
  try {
    const { default: Redis } = await import('ioredis')
    const redis = new (Redis as any)(env.REDIS_URL, {
      connectTimeout: 2000,
      retryStrategy: () => null,
      lazyConnect: true,
    })
    await (redis as any).connect()
    await (redis as any).quit()
    return true
  } catch {
    return false
  }
}

function createInMemoryQueue() {
  let processor: Processor | null = null

  return {
    async add(data: Record<string, unknown>, opts?: { attempts?: number; backoff?: { type: string; delay: number } }) {
      if (processor) {
        await processor({ data })
      }
    },
    process(fn: Processor) {
      processor = fn
    },
    on() {},
  }
}

async function createBullOrFallback(name: string) {
  const redisOk = await isRedisAvailable()
  if (!redisOk) {
    console.warn(`${DISABLED_QUEUE_WARNING} (${name})`)
    return createInMemoryQueue()
  }

  const { default: Bull } = await import('bull')
  const queue = new Bull(name, env.REDIS_URL)
  queue.on('error', (err: Error) => console.error(`${name} queue error:`, err))
  return queue as any
}

const emailQueuePromise = createBullOrFallback('email')
const reportQueuePromise = createBullOrFallback('report')

async function addToQueue(
  queuePromise: ReturnType<typeof createBullOrFallback>,
  data: Record<string, unknown>,
  opts?: { attempts?: number; backoff?: { type: string; delay: number } }
) {
  const q = await queuePromise
  await q.add(data, opts)
}

export const emailQueue = {
  add: (data: Record<string, unknown>, opts?: { attempts?: number; backoff?: { type: string; delay: number } }) =>
    addToQueue(emailQueuePromise, data, opts),
  process: async (fn: Processor) => {
    const q = await emailQueuePromise
    q.process(fn)
  },
}

export const reportQueue = {
  add: (data: Record<string, unknown>, opts?: { attempts?: number; backoff?: { type: string; delay: number } }) =>
    addToQueue(reportQueuePromise, data, opts),
  process: async (fn: Processor) => {
    const q = await reportQueuePromise
    q.process(fn)
  },
}
