export type Scenario = 'Resting' | 'Light activity' | 'Moderate activity'

export interface Inputs {
  baselineHr: number
  strokeVolume: number
  systolic: number
  diastolic: number
  respiratoryRate: number
  tidalVolume: number
}

export interface Snapshot {
  time: number
  heartRate: number
  systolic: number
  diastolic: number
  cardiacOutput: number
  strokeVolume: number
  respiratoryRate: number
  tidalVolume: number
  minuteVentilation: number
}

const scenarioFactors: Record<Scenario, number> = {
  Resting: 1,
  'Light activity': 1.22,
  'Moderate activity': 1.48,
}

export function calculateSnapshot(inputs: Inputs, scenario: Scenario, time: number): Snapshot {
  const factor = scenarioFactors[scenario]
  // Illustrative response curves for an educational UI demo, not a validated physiological model.
  const ramp = Math.min(1, time / 18)
  // Keep the resting output exactly aligned with the user-set heart-rate input.
  // Activity response is represented by the scenario factor and ramp below.
  const heartRate = Math.round(inputs.baselineHr * (1 + (factor - 1) * ramp))
  const respiratoryRate = Math.round(inputs.respiratoryRate * (1 + (factor - 1) * ramp * 0.8))
  const strokeVolume = inputs.strokeVolume * (1 + (factor - 1) * 0.18 * ramp)
  const tidalVolume = inputs.tidalVolume * (1 + (factor - 1) * 0.45 * ramp)
  const systolic = Math.round(inputs.systolic + (factor - 1) * 24 * ramp)
  // During dynamic activity, systolic pressure rises in this teaching model; diastolic pressure changes only slightly.
  const diastolic = Math.round(inputs.diastolic + (factor - 1) * 2 * ramp)
  return {
    time,
    heartRate,
    systolic,
    diastolic,
    cardiacOutput: Number((heartRate * strokeVolume / 1000).toFixed(2)),
    strokeVolume: Number(strokeVolume.toFixed(0)),
    respiratoryRate,
    tidalVolume: Math.round(tidalVolume),
    minuteVentilation: Number((respiratoryRate * tidalVolume / 1000).toFixed(2)),
  }
}

export function restingSnapshot(inputs: Inputs): Snapshot {
  return calculateSnapshot(inputs, 'Resting', 18)
}
export interface PhysiologyInsight {
  title: string
  status: 'within-reference' | 'below-reference' | 'above-reference' | 'model-note'
  summary: string
  mechanism: string
}

/** Rule-based educational explanations; ranges are general adult resting references, not diagnostic cut-offs. */
export function explainPhysiology(inputs: Inputs, snapshot: Snapshot): PhysiologyInsight[] {
  const insights: PhysiologyInsight[] = []
  const add = (title: string, status: PhysiologyInsight['status'], summary: string, mechanism: string) => insights.push({ title, status, summary, mechanism })

  if (snapshot.heartRate < 60) add('Heart rate is below the common adult resting reference', 'below-reference', `${snapshot.heartRate} BPM is below 60 BPM in the current simulation.`, 'A slower rate means fewer beats per minute. If stroke volume stays constant, the model calculates a lower cardiac output. A low resting rate can also occur in well-trained people; the number alone does not identify a cause.')
  else if (snapshot.heartRate > 100) add('Heart rate is above the common adult resting reference', 'above-reference', `${snapshot.heartRate} BPM is above 100 BPM in the current simulation.`, 'More beats occur each minute. With stroke volume held constant, the model calculates a higher cardiac output. In real physiology, very fast rates can shorten ventricular filling time, so cardiac output does not necessarily keep rising in direct proportion.')
  else add('Heart rate is within the common adult resting reference', 'within-reference', `${snapshot.heartRate} BPM is within 60–100 BPM.`, 'Heart rate contributes directly to cardiac output in this model: cardiac output = heart rate × stroke volume. Activity, fitness, medication and many other factors can affect a real measurement.')

  if (snapshot.strokeVolume < 50) add('Stroke volume is set relatively low', 'below-reference', `${snapshot.strokeVolume} mL per beat is below the model's 50–100 mL comparison band.`, 'Stroke volume is the amount of blood ejected by a ventricle with each beat. At the same heart rate, a lower stroke volume reduces calculated cardiac output.')
  else if (snapshot.strokeVolume > 100) add('Stroke volume is set relatively high', 'above-reference', `${snapshot.strokeVolume} mL per beat is above the model's 50–100 mL comparison band.`, 'A larger volume per beat raises calculated cardiac output if heart rate is unchanged. The model does not simulate ventricular filling, contractility or vascular resistance.')
  else add('Stroke volume is within the model comparison band', 'within-reference', `${snapshot.strokeVolume} mL per beat is within 50–100 mL.`, 'Stroke volume and heart rate combine to determine the modelled cardiac output. This calculation does not represent the full mechanics of the heart.')

  if (snapshot.systolic >= 140 || snapshot.diastolic >= 90) add('Blood pressure is above the prototype comparison band', 'above-reference', `The current simulated pressure is ${snapshot.systolic}/${snapshot.diastolic} mmHg.`, 'Pressure is influenced by cardiac output and systemic vascular resistance. This prototype displays the entered pressure and does not calculate pressure from vascular mechanics or classify an individual clinically.')
  else if (snapshot.systolic < 90 || snapshot.diastolic < 60) add('Blood pressure is below the prototype comparison band', 'below-reference', `The current simulated pressure is ${snapshot.systolic}/${snapshot.diastolic} mmHg.`, 'Blood pressure reflects the interaction of cardiac output and vascular resistance. The current model does not simulate those mechanisms in enough detail to infer a cause or outcome.')
  else add('Blood pressure is near the prototype reference setting', 'within-reference', `The current simulated pressure is ${snapshot.systolic}/${snapshot.diastolic} mmHg.`, 'These values are treated as user-entered inputs. The prototype does not derive them from heart rate, stroke volume or vessel properties.')

  if (snapshot.respiratoryRate < 12) add('Respiratory rate is below the common adult resting reference', 'below-reference', `${snapshot.respiratoryRate} breaths/min is below 12 in the current simulation.`, 'A lower breathing frequency reduces the number of breaths per minute. With tidal volume unchanged, calculated minute ventilation decreases. The model does not calculate carbon dioxide or oxygen exchange.')
  else if (snapshot.respiratoryRate > 20) add('Respiratory rate is above the common adult resting reference', 'above-reference', `${snapshot.respiratoryRate} breaths/min is above 20 in the current simulation.`, 'A higher breathing frequency increases the number of breaths per minute. With tidal volume unchanged, calculated minute ventilation rises. Faster breathing can have many causes and this value alone is not diagnostic.')
  else add('Respiratory rate is within the common adult resting reference', 'within-reference', `${snapshot.respiratoryRate} breaths/min is within 12–20.`, 'Respiratory rate determines how frequently the lungs cycle. Together with tidal volume it sets the modelled minute ventilation.')

  if (snapshot.tidalVolume < 400) add('Tidal volume is set relatively low', 'below-reference', `${snapshot.tidalVolume} mL per breath is below the model's 400–600 mL comparison band.`, 'Tidal volume is the air moved in or out during one quiet breath. At the same respiratory rate, a smaller tidal volume lowers calculated minute ventilation. Effective alveolar ventilation also depends on anatomical dead space, which is not modelled here.')
  else if (snapshot.tidalVolume > 600) add('Tidal volume is set relatively high', 'above-reference', `${snapshot.tidalVolume} mL per breath is above the model's 400–600 mL comparison band.`, 'A larger breath increases calculated minute ventilation if breathing frequency is unchanged. The animation shows greater lung expansion as a visual cue, not a measured change in lung tissue volume.')
  else add('Tidal volume is within the model comparison band', 'within-reference', `${snapshot.tidalVolume} mL per breath is within 400–600 mL.`, 'Tidal volume multiplied by respiratory rate gives the modelled minute ventilation. The model does not account for dead space or gas exchange.')

  add('Calculated system outputs', 'model-note', `Cardiac output: ${snapshot.cardiacOutput.toFixed(2)} L/min · Minute ventilation: ${snapshot.minuteVentilation.toFixed(2)} L/min.`, 'Cardiac output = heart rate × stroke volume. Minute ventilation = respiratory rate × tidal volume. These are simplified calculations; the animation and explanations are educational representations, not clinical predictions.')
  return insights
}
