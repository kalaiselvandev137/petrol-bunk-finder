import { RekognitionClient, CompareFacesCommand } from '@aws-sdk/client-rekognition'
import fs from 'fs/promises'
import path from 'path'

// Credentials come from the standard AWS chain (AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY env vars or an IAM role).
const client = new RekognitionClient({ region: process.env.AWS_REGION || 'ap-south-1' })
const DEFAULT_THRESHOLD = 90 // similarity %, raise for stricter matching

export const loadReference = (relPath) => {
  const projectRoot = process.cwd() // folder you run `node` from
  const uploadsDir = path.resolve(projectRoot, 'uploads')

  const clean = String(relPath).replace(/\\/g, '/').replace(/^\/+/, '')
  const full = path.resolve(projectRoot, clean)

  if (!full.startsWith(uploadsDir + path.sep)) throw new Error('Invalid reference path')

  return fs.readFile(full)
}

// threshold is optional so the mobile controller keeps working unchanged
export async function compareFaces(selfieBytes, referenceBytes, threshold = DEFAULT_THRESHOLD) {
  try {
    const out = await client.send(new CompareFacesCommand({
      SourceImage: { Bytes: selfieBytes },
      TargetImage: { Bytes: referenceBytes },
      SimilarityThreshold: threshold,
      QualityFilter: 'AUTO',
    }))
    const best = out.FaceMatches?.[0]
    return { matched: !!best, similarity: best?.Similarity ?? 0 }
  } catch (e) {
    // thrown when no face is found in an image
    if (e.name === 'InvalidParameterException') return { matched: false, similarity: 0, noFace: true }
    throw e
  }
}
