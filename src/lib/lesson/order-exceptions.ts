// Stellungen mit der Zeitangabe vor oder nach dem Subjekt (time-order.ts), die beim Satzbau bewusst nicht als richtig
// gelten: Satz-ID → Stellung (mit Satzzeichen, wie timeOrders sie liefert) → Begründung. Die Begründungen sind
// sprachliche Entscheidungen; neue Einträge nur mit Freigabe des Nutzers (Regel: docs/lerninhalte.md, „sentences.json“).
// Die Inhaltsprüfung (scripts/content/order-rules.ts) prüft, dass es Satz und Stellung noch gibt.
import type { OrderExceptions } from './time-order.ts'

export const ORDER_EXCEPTIONS: OrderExceptions = {
  'h1-l25-s15': {
    '十二点我睡。':
      'Vorn stünde die Uhrzeit als bekannter Rahmen; hier ist sie die neue Information (Antwort auf 你几点睡？) und steht nach dem Subjekt. Mit dem bloßen 睡 am Ende klingt die Stellung abgehackt. Noch nicht ganz sicher: Gilt die Stellung als natürlich, kommt sie unter alt.',
  },
  'h1-l25-s22': {
    '我妹妹是中学生，十点她睡觉。':
      'Der zweite Satzteil spricht mit 她 weiter über 我妹妹: Das Thema bleibt vorn, die Zeit folgt (她十点睡觉). Die Uhrzeit vor 她 wirkte wie ein neuer Rahmen mitten im Satz.',
  },
  'h1-l25-s23': {
    '七点我起床，你呢？':
      '你呢 fragt nach der Uhrzeit. Sie ist hier die neue Information und steht deshalb nach dem Subjekt; vorn wäre sie der Rahmen, und 你呢 fragte nach etwas anderem.',
  },
}
