// Worker für checkPlansParallel (plan-rules.ts): prüft seinen Anteil der Runden und meldet das Ergebnis zurück.
import { parentPort, workerData } from 'node:worker_threads'
import { planResults, type CourseFiles, type PlanShare, type WorkerProgress } from './plan-rules.ts'

const { files, share } = workerData as { files: CourseFiles; share: PlanShare }
// Zwischenstand alle 25 Runden (für die Ausgabe je zehn Prozent), am Ende das Ergebnis
const progress = (done: number, rounds: number) => {
  if (done % 25 === 0) parentPort!.postMessage({ done, rounds } satisfies WorkerProgress)
}
parentPort!.postMessage(planResults(files, share, progress))
