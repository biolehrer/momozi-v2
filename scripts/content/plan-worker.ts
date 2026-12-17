// Worker für checkPlansParallel (plan-rules.ts): prüft seinen Anteil der Runden und meldet das Ergebnis zurück.
import { parentPort, workerData } from 'node:worker_threads'
import { planResults, type CourseFiles, type PlanShare } from './plan-rules.ts'

const { files, share } = workerData as { files: CourseFiles; share: PlanShare }
parentPort!.postMessage(planResults(files, share))
