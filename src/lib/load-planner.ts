import type {
  BoundingBoxCm,
  CameraPreset,
  ContainerSpec,
  PalletTemplate,
  PlannerDocument,
  PlannerSummary,
  PlannerWarning,
  PlacedPallet,
  PlacementValidation,
} from "@/lib/types/load-planner"

export const LOAD_PLANNER_STORAGE_KEY = "load-planner-store-v2"
export const LOAD_PLANNER_DEFAULT_CAMERA: CameraPreset = "isometric"
export const SUPPORT_OVERLAP_RATIO = 0.7
export const PALLET_CARTON_OVERHANG_RATIO = 0.15
const EPSILON = 0.01

export const CONTAINER_PRESETS: ContainerSpec[] = [
  {
    id: "truck-box-7_5t",
    type: "truck",
    label: "Box Truck 7.5T",
    innerLengthCm: 620,
    innerWidthCm: 245,
    innerHeightCm: 240,
    maxPayloadKg: 3500,
  },
  {
    id: "truck-box-12t",
    type: "truck",
    label: "Box Truck 12T",
    innerLengthCm: 720,
    innerWidthCm: 245,
    innerHeightCm: 255,
    maxPayloadKg: 7000,
  },
  {
    id: "truck-box-18t",
    type: "truck",
    label: "Rigid Truck 18T",
    innerLengthCm: 860,
    innerWidthCm: 248,
    innerHeightCm: 260,
    maxPayloadKg: 10000,
  },
  {
    id: "trailer-standard",
    type: "trailer",
    label: "Curtainsider Trailer",
    innerLengthCm: 1360,
    innerWidthCm: 248,
    innerHeightCm: 270,
    maxPayloadKg: 24000,
  },
  {
    id: "container-20ft",
    type: "container",
    label: "Container 20' DC",
    innerLengthCm: 589,
    innerWidthCm: 235,
    innerHeightCm: 239,
    maxPayloadKg: 28230,
  },
  {
    id: "container-40ft-hc",
    type: "container",
    label: "Container 40' HC",
    innerLengthCm: 1203,
    innerWidthCm: 235,
    innerHeightCm: 269,
    maxPayloadKg: 26500,
  },
]

export const PALLET_TYPE_DIMENSIONS: Record<string, { lengthCm: number; widthCm: number; heightCm: number }> = {
  euro: { lengthCm: 120, widthCm: 80, heightCm: 15 },
  industrial: { lengthCm: 120, widthCm: 100, heightCm: 15 },
  custom: { lengthCm: 120, widthCm: 80, heightCm: 15 },
}

export const DEFAULT_PALLET_TEMPLATE: PalletTemplate = {
  id: "template-default",
  name: "Europallet",
  color: "#D9B66B",
  visualMode: "detailed",
  palletBase: {
    type: "euro",
    lengthCm: 120,
    widthCm: 80,
    heightCm: 15,
  },
  loadPattern: {
    cartonLengthCm: 40,
    cartonWidthCm: 30,
    cartonHeightCm: 35,
    cartonWeightKg: 12,
    rows: 2,
    columns: 2,
    layers: 4,
    gapCm: 2,
    layerAlignment: "parallel",
    allowCartonRotation: false,
  },
  cartonCount: 12,
  simpleCargoHeightCm: 140,
  simpleCargoWeightKg: 500,
  stackable: true,
  maxStackWeightKg: 1000,
  showPalletBase: true,
  placementGapCm: 0,
}

export function createId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`
  }

  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`
}

export function clonePlannerDocument(document: PlannerDocument): PlannerDocument {
  return structuredClone(document)
}

export function createDefaultPlannerDocument(): PlannerDocument {
  return {
    version: 1,
    name: "Load Planner",
    container: structuredClone(CONTAINER_PRESETS[2]),
    templates: [structuredClone(DEFAULT_PALLET_TEMPLATE)],
    placements: [],
    updatedAt: new Date().toISOString(),
  }
}

export function getTemplateById(
  templates: PalletTemplate[],
  templateId: string
): PalletTemplate | undefined {
  return templates.find((template) => template.id === templateId)
}

export function isCartonOnlyTemplate(template: PalletTemplate): boolean {
  return template.showPalletBase === false
}

export function getTemplatePlacementGapCm(template: PalletTemplate): number {
  return Math.max(0, template.placementGapCm ?? 0)
}

function getTemplateHorizontalBoundsCm(
  template: PalletTemplate,
  rotated = false
): { minX: number; maxX: number; minZ: number; maxZ: number } {
  let minX = -template.palletBase.lengthCm / 2
  let maxX = template.palletBase.lengthCm / 2
  let minZ = -template.palletBase.widthCm / 2
  let maxZ = template.palletBase.widthCm / 2

  for (const carton of getCartonMeshLayout(template)) {
    const [cartonX, , cartonZ] = carton.position
    const [sizeX, , sizeZ] = carton.size
    const halfLength = sizeX / 2
    const halfWidth = sizeZ / 2

    minX = Math.min(minX, cartonX - halfLength)
    maxX = Math.max(maxX, cartonX + halfLength)
    minZ = Math.min(minZ, cartonZ - halfWidth)
    maxZ = Math.max(maxZ, cartonZ + halfWidth)
  }

  if (!rotated) {
    return { minX, maxX, minZ, maxZ }
  }

  const centerX = (minX + maxX) / 2
  const centerZ = (minZ + maxZ) / 2
  const corners = [
    { x: minX, z: minZ },
    { x: minX, z: maxZ },
    { x: maxX, z: minZ },
    { x: maxX, z: maxZ },
  ].map(({ x, z }) => ({
    x: centerX + (z - centerZ),
    z: centerZ - (x - centerX),
  }))

  return {
    minX: Math.min(...corners.map((corner) => corner.x)),
    maxX: Math.max(...corners.map((corner) => corner.x)),
    minZ: Math.min(...corners.map((corner) => corner.z)),
    maxZ: Math.max(...corners.map((corner) => corner.z)),
  }
}

export function getTemplateCenterOffsetCm(
  template: PalletTemplate
): { xCm: number; zCm: number } {
  const bounds = getTemplateHorizontalBoundsCm(template, false)

  return {
    xCm: round2((bounds.minX + bounds.maxX) / 2),
    zCm: round2((bounds.minZ + bounds.maxZ) / 2),
  }
}

export function getTemplateFootprintCm(
  template: PalletTemplate,
  rotated = false
): { lengthCm: number; widthCm: number } {
  const bounds = getTemplateHorizontalBoundsCm(template, rotated)

  return {
    lengthCm: bounds.maxX - bounds.minX,
    widthCm: bounds.maxZ - bounds.minZ,
  }
}

export function getPlacementCenterLimitsCm(
  template: PalletTemplate,
  container: ContainerSpec,
  rotated = false
): { minX: number; maxX: number; minZ: number; maxZ: number } {
  const bounds = getTemplateHorizontalBoundsCm(template, rotated)

  return {
    minX: -container.innerLengthCm / 2 - bounds.minX,
    maxX: container.innerLengthCm / 2 - bounds.maxX,
    minZ: -container.innerWidthCm / 2 - bounds.minZ,
    maxZ: container.innerWidthCm / 2 - bounds.maxZ,
  }
}

export function getCartonCount(template: PalletTemplate): number {
  if (template.visualMode !== "detailed" || !template.loadPattern) {
    return 1
  }

  const pattern = template.loadPattern
  return template.cartonCount ?? pattern.columns * pattern.rows * pattern.layers
}

function getTemplateLayerCapacity(template: PalletTemplate): number {
  if (template.visualMode !== "detailed" || !template.loadPattern) {
    return 1
  }

  const pattern = template.loadPattern
  return Math.max(1, pattern.columns * pattern.rows)
}

function getEffectiveLayerCount(template: PalletTemplate): number {
  if (template.visualMode !== "detailed" || !template.loadPattern) {
    return 1
  }

  const targetCartonCount = getCartonCount(template)
  const desiredLayerCount = Math.max(1, Math.min(template.loadPattern.layers, targetCartonCount))
  const layerCapacity = getTemplateLayerCapacity(template)
  const minimumLayerCount = Math.max(1, Math.ceil(targetCartonCount / layerCapacity))

  return Math.max(desiredLayerCount, minimumLayerCount)
}

function getLayerCartonCounts(template: PalletTemplate): number[] {
  const targetCartonCount = getCartonCount(template)
  const layerCount = getEffectiveLayerCount(template)
  const layerCapacity = getTemplateLayerCapacity(template)

  if (targetCartonCount <= 0) {
    return []
  }

  let remainingCartons = targetCartonCount

  return Array.from({ length: layerCount }, () => {
    if (remainingCartons <= 0) {
      return 0
    }

    const cartonsInLayer = Math.min(layerCapacity, remainingCartons)
    remainingCartons -= cartonsInLayer
    return cartonsInLayer
  })
}

function getUsedLayerCount(template: PalletTemplate): number {
  const layerCartonCounts = getLayerCartonCounts(template)

  for (let index = layerCartonCounts.length - 1; index >= 0; index -= 1) {
    if ((layerCartonCounts[index] ?? 0) > 0) {
      return index + 1
    }
  }

  return 0
}

export function getTemplateWeightKg(template: PalletTemplate): number {
  if (template.visualMode === "detailed" && template.loadPattern) {
    return round2(getCartonCount(template) * template.loadPattern.cartonWeightKg)
  }

  return round2(template.simpleCargoWeightKg)
}

export function getTemplateHeightCm(template: PalletTemplate): number {
  if (template.visualMode === "detailed" && template.loadPattern) {
    const layerCount = Math.max(1, getUsedLayerCount(template))
    return template.palletBase.heightCm + layerCount * template.loadPattern.cartonHeightCm
  }

  return template.palletBase.heightCm + template.simpleCargoHeightCm
}

export function getTemplateVolumeCm3(template: PalletTemplate): number {
  const footprint = getTemplateFootprintCm(template, false)
  return footprint.lengthCm * footprint.widthCm * getTemplateHeightCm(template)
}

export function getBoundingBoxCm(
  placement: PlacedPallet,
  template: PalletTemplate
): BoundingBoxCm {
  const horizontalBounds = getTemplateHorizontalBoundsCm(template, placement.rotated)
  const height = getTemplateHeightCm(template)

  return {
    minX: placement.xCm + horizontalBounds.minX,
    maxX: placement.xCm + horizontalBounds.maxX,
    minY: placement.yCm,
    maxY: placement.yCm + height,
    minZ: placement.zCm + horizontalBounds.minZ,
    maxZ: placement.zCm + horizontalBounds.maxZ,
  }
}

function getCollisionBoundsCm(
  placement: PlacedPallet,
  template: PalletTemplate,
  gapCm = getTemplatePlacementGapCm(template)
): BoundingBoxCm {
  const bounds = getBoundingBoxCm(placement, template)
  const gap = Math.max(0, gapCm)

  if (gap <= EPSILON) {
    return bounds
  }

  const halfGap = gap / 2

  return {
    minX: bounds.minX - halfGap,
    maxX: bounds.maxX + halfGap,
    minY: bounds.minY,
    maxY: bounds.maxY,
    minZ: bounds.minZ - halfGap,
    maxZ: bounds.maxZ + halfGap,
  }
}

interface TemplateSearchData {
  template: PalletTemplate
  heightCm: number
  placementGapCm: number
  weightKg: number
  horizontalBoundsByRotation: [
    { minX: number; maxX: number; minZ: number; maxZ: number },
    { minX: number; maxX: number; minZ: number; maxZ: number },
  ]
}

interface PlacementSearchEntry {
  placement: PlacedPallet
  templateData: TemplateSearchData
  bounds: BoundingBoxCm
}

interface PlacementSearchContext {
  entries: PlacementSearchEntry[]
  templateDataById: Map<string, TemplateSearchData>
}

function getTemplateSearchData(
  template: PalletTemplate,
  templateDataById: Map<string, TemplateSearchData>
): TemplateSearchData {
  const existing = templateDataById.get(template.id)
  if (existing) {
    return existing
  }

  const templateData: TemplateSearchData = {
    template,
    heightCm: getTemplateHeightCm(template),
    placementGapCm: getTemplatePlacementGapCm(template),
    weightKg: getTemplateWeightKg(template),
    horizontalBoundsByRotation: [
      getTemplateHorizontalBoundsCm(template, false),
      getTemplateHorizontalBoundsCm(template, true),
    ],
  }

  templateDataById.set(template.id, templateData)
  return templateData
}

function getBoundingBoxFromTemplateData(
  placement: PlacedPallet,
  templateData: TemplateSearchData
): BoundingBoxCm {
  const horizontalBounds = templateData.horizontalBoundsByRotation[placement.rotated ? 1 : 0]

  return {
    minX: placement.xCm + horizontalBounds.minX,
    maxX: placement.xCm + horizontalBounds.maxX,
    minY: placement.yCm,
    maxY: placement.yCm + templateData.heightCm,
    minZ: placement.zCm + horizontalBounds.minZ,
    maxZ: placement.zCm + horizontalBounds.maxZ,
  }
}

function getCollisionBoundsFromBounds(bounds: BoundingBoxCm, gapCm: number): BoundingBoxCm {
  const gap = Math.max(0, gapCm)

  if (gap <= EPSILON) {
    return bounds
  }

  const halfGap = gap / 2

  return {
    minX: bounds.minX - halfGap,
    maxX: bounds.maxX + halfGap,
    minY: bounds.minY,
    maxY: bounds.maxY,
    minZ: bounds.minZ - halfGap,
    maxZ: bounds.maxZ + halfGap,
  }
}

function createPlacementSearchContext(
  placements: PlacedPallet[],
  templates: PalletTemplate[]
): PlacementSearchContext {
  const templateDataById = new Map<string, TemplateSearchData>()
  for (const template of templates) {
    getTemplateSearchData(template, templateDataById)
  }

  const entries: PlacementSearchEntry[] = []
  for (const placement of placements) {
    const templateData = templateDataById.get(placement.templateId)
    if (!templateData) {
      continue
    }

    entries.push({
      placement,
      templateData,
      bounds: getBoundingBoxFromTemplateData(placement, templateData),
    })
  }

  return {
    entries,
    templateDataById,
  }
}

export function boxesOverlap(a: BoundingBoxCm, b: BoundingBoxCm): boolean {
  return !(
    a.maxX <= b.minX + EPSILON ||
    a.minX >= b.maxX - EPSILON ||
    a.maxY <= b.minY + EPSILON ||
    a.minY >= b.maxY - EPSILON ||
    a.maxZ <= b.minZ + EPSILON ||
    a.minZ >= b.maxZ - EPSILON
  )
}

export function getOverlapAreaCm2(a: BoundingBoxCm, b: BoundingBoxCm): number {
  const overlapX = Math.max(0, Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX))
  const overlapZ = Math.max(0, Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ))
  return overlapX * overlapZ
}

function isWithinContainer(bounds: BoundingBoxCm, container: ContainerSpec): boolean {
  return (
    bounds.minX >= -container.innerLengthCm / 2 - EPSILON &&
    bounds.maxX <= container.innerLengthCm / 2 + EPSILON &&
    bounds.minZ >= -container.innerWidthCm / 2 - EPSILON &&
    bounds.maxZ <= container.innerWidthCm / 2 + EPSILON &&
    bounds.minY >= -EPSILON &&
    bounds.maxY <= container.innerHeightCm + EPSILON
  )
}

function getHighestSupportY(
  candidate: PlacedPallet,
  template: PalletTemplate,
  existingPlacements: PlacedPallet[],
  templates: PalletTemplate[]
): number {
  const baseCandidate = { ...candidate, yCm: 0 }
  const footprintBounds = getBoundingBoxCm(baseCandidate, template)

  let supportY = 0

  for (const other of existingPlacements) {
    const otherTemplate = getTemplateById(templates, other.templateId)
    if (!otherTemplate) {
      continue
    }

    const otherBounds = getBoundingBoxCm(other, otherTemplate)
    const overlapArea = getOverlapAreaCm2(footprintBounds, otherBounds)

    if (overlapArea > EPSILON) {
      supportY = Math.max(supportY, otherBounds.maxY)
    }
  }

  return supportY
}

function getHighestSupportYWithContext(
  candidateBounds: BoundingBoxCm,
  existingEntries: PlacementSearchEntry[]
): number {
  let supportY = 0

  for (const entry of existingEntries) {
    const overlapArea = getOverlapAreaCm2(candidateBounds, entry.bounds)

    if (overlapArea > EPSILON) {
      supportY = Math.max(supportY, entry.bounds.maxY)
    }
  }

  return supportY
}

export function validatePlacement(
  candidate: PlacedPallet,
  template: PalletTemplate,
  existingPlacements: PlacedPallet[],
  templates: PalletTemplate[],
  container: ContainerSpec
): PlacementValidation {
  const candidateY = getHighestSupportY(candidate, template, existingPlacements, templates)
  const placedCandidate = { ...candidate, yCm: candidateY }
  const candidateBounds = getBoundingBoxCm(placedCandidate, template)

  if (!isWithinContainer(candidateBounds, container)) {
    return { valid: false, reason: "placementOutOfBounds", candidateY }
  }

  let overlapAreaSupported = 0
  const footprintArea =
    (candidateBounds.maxX - candidateBounds.minX) *
    (candidateBounds.maxZ - candidateBounds.minZ)

  for (const other of existingPlacements) {
    if (other.id === candidate.id) {
      continue
    }

    const otherTemplate = getTemplateById(templates, other.templateId)
    if (!otherTemplate) {
      continue
    }

    const otherBounds = getBoundingBoxCm(other, otherTemplate)
    const requiredGapCm = Math.max(
      getTemplatePlacementGapCm(template),
      getTemplatePlacementGapCm(otherTemplate)
    )
    const candidateCollisionBounds = getCollisionBoundsCm(placedCandidate, template, requiredGapCm)
    const otherCollisionBounds = getCollisionBoundsCm(other, otherTemplate, requiredGapCm)

    if (boxesOverlap(candidateCollisionBounds, otherCollisionBounds)) {
      return { valid: false, reason: "collision", candidateY }
    }

    if (Math.abs(otherBounds.maxY - candidateY) <= EPSILON) {
      const overlapArea = getOverlapAreaCm2(candidateBounds, otherBounds)
      if (overlapArea > 0) {
        overlapAreaSupported += overlapArea

        if (!otherTemplate.stackable) {
          return { valid: false, reason: "unsupportedStack", candidateY }
        }

        const sharedWeight = getTemplateWeightKg(template) * (overlapArea / footprintArea)
        if (
          otherTemplate.maxStackWeightKg !== null &&
          otherTemplate.maxStackWeightKg !== undefined &&
          sharedWeight > otherTemplate.maxStackWeightKg + EPSILON
        ) {
          return { valid: false, reason: "unsupportedStack", candidateY }
        }
      }
    }
  }

  if (candidateY > 0 && overlapAreaSupported / footprintArea < SUPPORT_OVERLAP_RATIO) {
    return { valid: false, reason: "unsupportedStack", candidateY }
  }

  return { valid: true, candidateY }
}

function validatePlacementWithContext(
  candidate: PlacedPallet,
  templateData: TemplateSearchData,
  existingEntries: PlacementSearchEntry[],
  container: ContainerSpec
): PlacementValidation {
  const baseCandidateBounds = getBoundingBoxFromTemplateData({ ...candidate, yCm: 0 }, templateData)
  const candidateY = getHighestSupportYWithContext(baseCandidateBounds, existingEntries)
  const placedCandidate = { ...candidate, yCm: candidateY }
  const candidateBounds = getBoundingBoxFromTemplateData(placedCandidate, templateData)

  if (!isWithinContainer(candidateBounds, container)) {
    return { valid: false, reason: "placementOutOfBounds", candidateY }
  }

  let overlapAreaSupported = 0
  const footprintArea =
    (candidateBounds.maxX - candidateBounds.minX) *
    (candidateBounds.maxZ - candidateBounds.minZ)

  for (const entry of existingEntries) {
    if (entry.placement.id === candidate.id) {
      continue
    }

    const requiredGapCm = Math.max(
      templateData.placementGapCm,
      entry.templateData.placementGapCm
    )
    const candidateCollisionBounds = getCollisionBoundsFromBounds(candidateBounds, requiredGapCm)
    const otherCollisionBounds = getCollisionBoundsFromBounds(entry.bounds, requiredGapCm)

    if (boxesOverlap(candidateCollisionBounds, otherCollisionBounds)) {
      return { valid: false, reason: "collision", candidateY }
    }

    if (Math.abs(entry.bounds.maxY - candidateY) <= EPSILON) {
      const overlapArea = getOverlapAreaCm2(candidateBounds, entry.bounds)
      if (overlapArea > 0) {
        overlapAreaSupported += overlapArea

        if (!entry.templateData.template.stackable) {
          return { valid: false, reason: "unsupportedStack", candidateY }
        }

        const sharedWeight = templateData.weightKg * (overlapArea / footprintArea)
        if (
          entry.templateData.template.maxStackWeightKg !== null &&
          entry.templateData.template.maxStackWeightKg !== undefined &&
          sharedWeight > entry.templateData.template.maxStackWeightKg + EPSILON
        ) {
          return { valid: false, reason: "unsupportedStack", candidateY }
        }
      }
    }
  }

  if (candidateY > 0 && overlapAreaSupported / footprintArea < SUPPORT_OVERLAP_RATIO) {
    return { valid: false, reason: "unsupportedStack", candidateY }
  }

  return { valid: true, candidateY }
}

export function getPlannerSummary(document: PlannerDocument): PlannerSummary {
  let totalPlacements = 0
  let totalCartons = 0
  let totalWeightKg = 0
  let usedVolumeCm3 = 0
  let maxHeightCm = 0
  let usedFloorAreaCm2 = 0
  const warnings = new Set<PlannerWarning>()

  for (const placement of document.placements) {
    const template = getTemplateById(document.templates, placement.templateId)
    if (!template) {
      warnings.add("placementOutOfBounds")
      continue
    }

    const validation = validatePlacement(
      placement,
      template,
      document.placements.filter((item) => item.id !== placement.id),
      document.templates,
      document.container
    )

    totalPlacements += 1
    totalCartons += getCartonCount(template)
    totalWeightKg += getTemplateWeightKg(template)
    usedVolumeCm3 += getTemplateVolumeCm3(template)
    maxHeightCm = Math.max(maxHeightCm, placement.yCm + getTemplateHeightCm(template))

    if (placement.yCm <= EPSILON) {
      const footprint = getTemplateFootprintCm(template, placement.rotated)
      usedFloorAreaCm2 += footprint.lengthCm * footprint.widthCm
    }

    if (!validation.valid) {
      if (validation.reason === "collision") {
        warnings.add("placementOutOfBounds")
      } else if (validation.reason) {
        warnings.add(validation.reason)
      }
    }
  }

  if (totalWeightKg > document.container.maxPayloadKg) {
    warnings.add("payloadExceeded")
  }

  if (maxHeightCm > document.container.innerHeightCm) {
    warnings.add("heightExceeded")
  }

  return {
    totalPlacements,
    totalCartons,
    totalWeightKg: round2(totalWeightKg),
    usedFloorAreaCm2: round2(usedFloorAreaCm2),
    usedVolumeCm3: round2(usedVolumeCm3),
    maxHeightCm: round2(maxHeightCm),
    remainingPayloadKg: round2(document.container.maxPayloadKg - totalWeightKg),
    warnings: Array.from(warnings),
  }
}

export function resolvePlacementsWithGravity(
  placements: PlacedPallet[],
  templates: PalletTemplate[],
  container: ContainerSpec
): PlacedPallet[] {
  const resolved: PlacedPallet[] = []
  const orderedPlacements = [...placements].sort((left, right) => {
    if (Math.abs(left.yCm - right.yCm) > EPSILON) {
      return left.yCm - right.yCm
    }

    if (Math.abs(left.xCm - right.xCm) > EPSILON) {
      return left.xCm - right.xCm
    }

    if (Math.abs(left.zCm - right.zCm) > EPSILON) {
      return left.zCm - right.zCm
    }

    return left.id.localeCompare(right.id)
  })

  for (const placement of orderedPlacements) {
    const template = getTemplateById(templates, placement.templateId)
    if (!template) {
      resolved.push(placement)
      continue
    }

    const validation = validatePlacement(
      { ...placement, yCm: 0 },
      template,
      resolved,
      templates,
      container
    )

    resolved.push({
      ...placement,
      yCm: validation.candidateY,
    })
  }

  return resolved
}

function normalizeCandidatePosition(value: number, min: number, max: number): number | null {
  const rounded = round2(value)

  if (rounded < min - EPSILON || rounded > max + EPSILON) {
    return null
  }

  return round2(Math.min(max, Math.max(min, rounded)))
}

function buildAxisCandidatesWithContext(
  axis: "x" | "z",
  min: number,
  max: number,
  footprintSize: number,
  templateGapCm: number,
  entries: PlacementSearchEntry[]
): number[] {
  const candidates = new Set<number>()
  const coarseStep = Math.max(10, Math.min(20, Math.round(footprintSize / 2)))

  const addCandidate = (value: number) => {
    const normalized = normalizeCandidatePosition(value, min, max)
    if (normalized !== null) {
      candidates.add(normalized)
    }
  }

  addCandidate(min)
  addCandidate(max)
  addCandidate((min + max) / 2)
  addCandidate(0)

  for (let value = min; value <= max + EPSILON; value += coarseStep) {
    addCandidate(value)
  }

  for (const entry of entries) {
    const bounds = entry.bounds
    const center = axis === "x" ? entry.placement.xCm : entry.placement.zCm
    const minBound = axis === "x" ? bounds.minX : bounds.minZ
    const maxBound = axis === "x" ? bounds.maxX : bounds.maxZ

    addCandidate(center)
    const requiredGap = Math.max(templateGapCm, entry.templateData.placementGapCm)

    addCandidate(minBound - footprintSize / 2 - requiredGap)
    addCandidate(maxBound + footprintSize / 2 + requiredGap)
    addCandidate(minBound + footprintSize / 2)
    addCandidate(maxBound - footprintSize / 2)
  }

  return Array.from(candidates).sort((left, right) => left - right)
}

function sortCandidatesByPreference(
  candidates: number[],
  target: number
): number[] {
  return [...candidates].sort((left, right) => {
    const leftOffset = Math.abs(left - target)
    const rightOffset = Math.abs(right - target)

    if (Math.abs(leftOffset - rightOffset) > EPSILON) {
      return leftOffset - rightOffset
    }

    return left - right
  })
}

function buildCompactAxisTargets(
  min: number,
  max: number,
  itemSize: number,
  gapCm: number
): number[] {
  const span = max - min
  const step = itemSize + Math.max(0, gapCm)

  if (span <= EPSILON || step <= EPSILON) {
    return [round2((min + max) / 2)]
  }

  const laneCount = Math.max(1, Math.floor(span / step) + 1)
  if (laneCount <= 1) {
    return [round2((min + max) / 2)]
  }

  const targets: number[] = []
  for (let index = 0; index < laneCount; index += 1) {
    const offsetIndex =
      index % 2 === 0 ? Math.floor(index / 2) : laneCount - 1 - Math.floor(index / 2)
    const target = min + offsetIndex * step

    if (target >= min - EPSILON && target <= max + EPSILON) {
      targets.push(round2(target))
    }
  }

  return Array.from(new Set(targets))
}

function sortCandidatesByTargets(
  candidates: number[],
  targets: number[]
): number[] {
  if (targets.length === 0) {
    return [...candidates]
  }

  return [...candidates].sort((left, right) => {
    const leftOffset = Math.min(...targets.map((target) => Math.abs(left - target)))
    const rightOffset = Math.min(...targets.map((target) => Math.abs(right - target)))

    if (Math.abs(leftOffset - rightOffset) > EPSILON) {
      return leftOffset - rightOffset
    }

    return left - right
  })
}

function getNearestTargetOffset(
  value: number,
  targets: number[]
): number {
  if (targets.length === 0) {
    return Number.POSITIVE_INFINITY
  }

  return Math.min(...targets.map((target) => Math.abs(value - target)))
}

function findNextAvailablePlacementWithContext(
  templateData: TemplateSearchData,
  context: PlacementSearchContext,
  container: ContainerSpec
): PlacedPallet | null {
  const allowStacking = templateData.template.stackable
  let bestPlacement: PlacedPallet | null = null
  let bestUsesFloor = Number.POSITIVE_INFINITY
  let bestY = Number.POSITIVE_INFINITY
  let bestEndOffset = Number.POSITIVE_INFINITY
  let bestCrossTargetOffset = Number.POSITIVE_INFINITY

  for (const rotated of [false, true]) {
    const templateBounds = templateData.horizontalBoundsByRotation[rotated ? 1 : 0]
    const footprint = {
      lengthCm: templateBounds.maxX - templateBounds.minX,
      widthCm: templateBounds.maxZ - templateBounds.minZ,
    }
    const startX = -container.innerLengthCm / 2 - templateBounds.minX
    const endX = container.innerLengthCm / 2 - templateBounds.maxX
    const startZ = -container.innerWidthCm / 2 - templateBounds.minZ
    const endZ = container.innerWidthCm / 2 - templateBounds.maxZ

    if (startX > endX || startZ > endZ) {
      continue
    }

    const xCandidates = sortCandidatesByPreference(
      buildAxisCandidatesWithContext(
        "x",
        startX,
        endX,
        footprint.lengthCm,
        templateData.placementGapCm,
        context.entries
      ),
      startX
    )
    const zTargets = buildCompactAxisTargets(
      startZ,
      endZ,
      footprint.widthCm,
      templateData.placementGapCm
    )
    const zCandidates = sortCandidatesByTargets(
      buildAxisCandidatesWithContext(
        "z",
        startZ,
        endZ,
        footprint.widthCm,
        templateData.placementGapCm,
        context.entries
      ),
      zTargets
    )

    for (const z of zCandidates) {
      for (const x of xCandidates) {
        const candidate: PlacedPallet = {
          id: createId("placement"),
          templateId: templateData.template.id,
          xCm: x,
          yCm: 0,
          zCm: z,
          rotated,
        }

        const validation = validatePlacementWithContext(
          candidate,
          templateData,
          context.entries,
          container
        )
        if (!validation.valid) {
          continue
        }

        if (!allowStacking && validation.candidateY > EPSILON) {
          continue
        }

        const usesFloor = validation.candidateY <= EPSILON ? 1 : 0
        const endOffset = Math.abs(x - startX)
        const crossTargetOffset = getNearestTargetOffset(z, zTargets)
        const isBetterTieBreak =
          endOffset < bestEndOffset - EPSILON ||
          (Math.abs(endOffset - bestEndOffset) <= EPSILON &&
            (crossTargetOffset < bestCrossTargetOffset - EPSILON ||
              (Math.abs(crossTargetOffset - bestCrossTargetOffset) <= EPSILON &&
                (bestPlacement === null ||
                  z < bestPlacement.zCm - EPSILON ||
                  (Math.abs(z - bestPlacement.zCm) <= EPSILON &&
                    x < bestPlacement.xCm - EPSILON)))))
        const shouldReplace =
          usesFloor < bestUsesFloor ||
          (usesFloor === bestUsesFloor &&
            (isBetterTieBreak ||
              ((Math.abs(endOffset - bestEndOffset) <= EPSILON &&
                Math.abs(crossTargetOffset - bestCrossTargetOffset) <= EPSILON) &&
                validation.candidateY < bestY - EPSILON)))

        if (shouldReplace) {
          bestUsesFloor = usesFloor
          bestY = validation.candidateY
          bestEndOffset = endOffset
          bestCrossTargetOffset = crossTargetOffset
          bestPlacement = {
            ...candidate,
            yCm: validation.candidateY,
          }
        }
      }
    }
  }

  return bestPlacement
}

export function findAvailablePlacements(
  template: PalletTemplate,
  placements: PlacedPallet[],
  templates: PalletTemplate[],
  container: ContainerSpec,
  quantity: number
): PlacedPallet[] {
  if (quantity <= 0) {
    return []
  }

  const context = createPlacementSearchContext(placements, templates)
  const templateData = context.templateDataById.get(template.id)
  if (!templateData) {
    return []
  }

  const nextPlacements: PlacedPallet[] = []

  for (let index = 0; index < quantity; index += 1) {
    const nextPlacement = findNextAvailablePlacementWithContext(templateData, context, container)
    if (!nextPlacement) {
      break
    }

    nextPlacements.push(nextPlacement)
    context.entries.push({
      placement: nextPlacement,
      templateData,
      bounds: getBoundingBoxFromTemplateData(nextPlacement, templateData),
    })
  }

  return nextPlacements
}

export function findNextAvailablePlacement(
  template: PalletTemplate,
  placements: PlacedPallet[],
  templates: PalletTemplate[],
  container: ContainerSpec
): PlacedPallet | null {
  return findAvailablePlacements(template, placements, templates, container, 1)[0] ?? null
}

export function getMaxAdditionalPlacements(
  template: PalletTemplate,
  placements: PlacedPallet[],
  templates: PalletTemplate[],
  container: ContainerSpec
): number {
  const itemVolumeCm3 = Math.max(getTemplateVolumeCm3(template), 1)
  const itemWeightKg = Math.max(getTemplateWeightKg(template), EPSILON)
  const itemHeightCm = Math.max(getTemplateHeightCm(template), 1)
  const footprint = getTemplateFootprintCm(template, false)
  const paddedLengthCm = Math.max(1, footprint.lengthCm + getTemplatePlacementGapCm(template))
  const paddedWidthCm = Math.max(1, footprint.widthCm + getTemplatePlacementGapCm(template))
  const itemFootprintAreaCm2 = paddedLengthCm * paddedWidthCm
  const containerVolumeCm3 =
    container.innerLengthCm * container.innerWidthCm * container.innerHeightCm
  const containerFloorAreaCm2 = container.innerLengthCm * container.innerWidthCm
  const usedVolumeCm3 = placements.reduce((total, placement) => {
    const placementTemplate = getTemplateById(templates, placement.templateId)
    if (!placementTemplate) {
      return total
    }

    return total + getTemplateVolumeCm3(placementTemplate)
  }, 0)
  const usedWeightKg = placements.reduce((total, placement) => {
    const placementTemplate = getTemplateById(templates, placement.templateId)
    if (!placementTemplate) {
      return total
    }

    return total + getTemplateWeightKg(placementTemplate)
  }, 0)
  const remainingVolumeCm3 = Math.max(0, containerVolumeCm3 - usedVolumeCm3)
  const remainingPayloadKg = Math.max(0, container.maxPayloadKg - usedWeightKg)
  const volumeBound = Math.max(0, Math.floor(remainingVolumeCm3 / itemVolumeCm3))
  const payloadBound = Math.max(0, Math.floor(remainingPayloadKg / itemWeightKg))
  const floorBound = Math.max(0, Math.ceil(containerFloorAreaCm2 / itemFootprintAreaCm2))
  const stackLevelsBound = template.stackable
    ? Math.max(1, Math.ceil(container.innerHeightCm / itemHeightCm))
    : 1
  const heightBound = floorBound * stackLevelsBound

  return Math.max(0, Math.min(volumeBound, payloadBound, heightBound))
}

export interface CartonMeshDatum {
  key: string
  position: [number, number, number]
  size: [number, number, number]
  rotationY: number
}

function getEffectiveCartonGapCm(
  requestedGapCm: number,
  itemSizeCm: number,
  itemCount: number,
  availableSpanCm: number,
  extraSpanCm = 0
): number {
  const safeRequestedGap = Math.max(0, requestedGapCm)

  if (itemCount <= 1) {
    return safeRequestedGap
  }

  const remainingSpan = availableSpanCm + Math.max(0, extraSpanCm) - itemCount * itemSizeCm
  if (remainingSpan <= 0) {
    return 0
  }

  const maxGapCm = remainingSpan / (itemCount - 1)
  return Math.min(safeRequestedGap, maxGapCm)
}

function getPackedAxisCentersCm(
  itemCount: number,
  itemSizeCm: number,
  availableSpanCm: number,
  requestedGapCm: number,
  alignment: "center" | "start" | "end" = "center"
): number[] {
  if (itemCount <= 0) {
    return []
  }

  if (itemCount === 1) {
    return [0]
  }

  const allowedOverhangCm = itemSizeCm * PALLET_CARTON_OVERHANG_RATIO
  const gapAllowanceCm =
    alignment === "center" ? allowedOverhangCm * 2 : allowedOverhangCm
  const effectiveGapCm = getEffectiveCartonGapCm(
    requestedGapCm,
    itemSizeCm,
    itemCount,
    availableSpanCm,
    gapAllowanceCm
  )
  const baseMinCenterCm = -availableSpanCm / 2 + itemSizeCm / 2
  const baseMaxCenterCm = availableSpanCm / 2 - itemSizeCm / 2
  const centerStepCm = itemSizeCm + effectiveGapCm

  if (alignment === "center") {
    const slotSpanCm =
      (availableSpanCm - (itemCount - 1) * effectiveGapCm) / itemCount
    const slotStartCm = -availableSpanCm / 2
    const middleIndex = (itemCount - 1) / 2

    return Array.from({ length: itemCount }, (_, index) => {
      const slotMinCm = slotStartCm + index * (slotSpanCm + effectiveGapCm)
      const slotMaxCm = slotMinCm + slotSpanCm
      let targetCenterCm = (slotMinCm + slotMaxCm) / 2

      if (index < middleIndex) {
        targetCenterCm = slotMaxCm - itemSizeCm / 2
      } else if (index > middleIndex) {
        targetCenterCm = slotMinCm + itemSizeCm / 2
      }

      let minCenterCm = baseMinCenterCm
      let maxCenterCm = baseMaxCenterCm

      if (index < middleIndex) {
        minCenterCm -= allowedOverhangCm
      } else if (index > middleIndex) {
        maxCenterCm += allowedOverhangCm
      }

      if (minCenterCm >= maxCenterCm - EPSILON) {
        return 0
      }

      return round2(Math.min(maxCenterCm, Math.max(minCenterCm, targetCenterCm)))
    })
  }

  const minStartCenterCm =
    alignment === "start"
      ? baseMinCenterCm
      : baseMinCenterCm - allowedOverhangCm
  const maxEndCenterCm =
    alignment === "start"
      ? baseMaxCenterCm + allowedOverhangCm
      : baseMaxCenterCm
  const maxStartCenterCm = maxEndCenterCm - centerStepCm * (itemCount - 1)

  if (
    minStartCenterCm >= maxEndCenterCm - EPSILON ||
    maxStartCenterCm <= minStartCenterCm + EPSILON
  ) {
    return Array.from({ length: itemCount }, () => 0)
  }

  let startCenterCm = (minStartCenterCm + maxStartCenterCm) / 2
  if (alignment === "start") {
    startCenterCm = minStartCenterCm
  } else if (alignment === "end") {
    startCenterCm = maxStartCenterCm
  }

  return Array.from({ length: itemCount }, (_, index) =>
    round2(
      Math.min(
        maxEndCenterCm,
        Math.max(minStartCenterCm, startCenterCm + index * centerStepCm)
      )
    )
  )
}

export function getCartonMeshLayout(template: PalletTemplate): CartonMeshDatum[] {
  if (template.visualMode !== "detailed" || !template.loadPattern) {
    const showPalletBase = template.showPalletBase !== false
    return [
      {
        key: "simple-cargo",
        position: [
          0,
          template.palletBase.heightCm + template.simpleCargoHeightCm / 2,
          0,
        ],
        size: [
          showPalletBase ? Math.max(10, template.palletBase.lengthCm - 4) : template.palletBase.lengthCm,
          template.simpleCargoHeightCm,
          showPalletBase ? Math.max(10, template.palletBase.widthCm - 4) : template.palletBase.widthCm,
        ],
        rotationY: 0,
      },
    ]
  }

  const pattern = template.loadPattern
  const layout: CartonMeshDatum[] = []
  const targetCartonCount = getCartonCount(template)
  const layerCartonCounts = getLayerCartonCounts(template)
  const slotFillCounts = Array.from({ length: pattern.rows }, () =>
    Array.from({ length: pattern.columns }, () => 0)
  )
  let placedCartons = 0

  for (let layer = 0; layer < layerCartonCounts.length; layer += 1) {
    const cartonsInLayer = layerCartonCounts[layer] ?? 0

    if (cartonsInLayer <= 0) {
      continue
    }

    const rotateLayer = pattern.layerAlignment === "rotated" && layer % 2 === 1
    const columnAlignment =
      pattern.layerAlignment === "h-mirrored"
        ? layer % 2 === 0
          ? "start"
          : "end"
        : "center"
    const rowAlignment =
      pattern.layerAlignment === "v-mirrored"
        ? layer % 2 === 0
          ? "start"
          : "end"
        : "center"
    const baseLength = rotateLayer ? pattern.cartonWidthCm : pattern.cartonLengthCm
    const baseWidth = rotateLayer ? pattern.cartonLengthCm : pattern.cartonWidthCm
    const columnCenters = getPackedAxisCentersCm(
      pattern.columns,
      baseLength,
      template.palletBase.lengthCm,
      pattern.gapCm,
      columnAlignment
    )
    const rowCenters = getPackedAxisCentersCm(
      pattern.rows,
      baseWidth,
      template.palletBase.widthCm,
      pattern.gapCm,
      rowAlignment
    )
    const rowOrder = Array.from({ length: pattern.rows }, (_, index) => index)
    const columnOrder = Array.from({ length: pattern.columns }, (_, index) => index)
    if (rowAlignment === "end") {
      rowOrder.reverse()
    }
    if (columnAlignment === "end") {
      columnOrder.reverse()
    }
    const baseOrderedSlots = rowOrder.flatMap((row) =>
      columnOrder.map((column) => ({
        row,
        column,
      }))
    )
    const slotsForLayer = [...baseOrderedSlots]
      .sort((left, right) => {
        const leftFillCount = slotFillCounts[left.row]?.[left.column] ?? 0
        const rightFillCount = slotFillCounts[right.row]?.[right.column] ?? 0

        if (leftFillCount !== rightFillCount) {
          return leftFillCount - rightFillCount
        }

        const leftRank = baseOrderedSlots.findIndex(
          (slot) => slot.row === left.row && slot.column === left.column
        )
        const rightRank = baseOrderedSlots.findIndex(
          (slot) => slot.row === right.row && slot.column === right.column
        )

        return leftRank - rightRank
      })
      .slice(0, cartonsInLayer)

    for (const { row, column } of slotsForLayer) {
      if (placedCartons >= targetCartonCount) {
        break
      }

      const alternateRotation =
        pattern.allowCartonRotation && (row + column + layer) % 2 === 1
      const useRotatedCarton = rotateLayer || alternateRotation
      const length = useRotatedCarton ? pattern.cartonWidthCm : pattern.cartonLengthCm
      const width = useRotatedCarton ? pattern.cartonLengthCm : pattern.cartonWidthCm

      layout.push({
        key: `main-${layer}-${row}-${column}`,
        position: [
          columnCenters[column] ?? 0,
          template.palletBase.heightCm +
            pattern.cartonHeightCm / 2 +
            layer * pattern.cartonHeightCm,
          rowCenters[row] ?? 0,
        ],
        size: [length, pattern.cartonHeightCm, width],
        rotationY: useRotatedCarton ? Math.PI / 2 : 0,
      })
      slotFillCounts[row][column] += 1
      placedCartons += 1
    }
  }

  return layout
}

export function formatDimensionsCm(lengthCm: number, widthCm: number, heightCm: number): string {
  return `${round2(lengthCm)} x ${round2(widthCm)} x ${round2(heightCm)} cm`
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100
}
