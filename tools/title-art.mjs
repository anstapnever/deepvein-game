// Convert an existing, HUD-free Deepvein capture to a compact menu background.
import sharp from 'sharp'
await sharp('deliverables/02-diver.png').webp({quality:94,effort:5}).toFile('public/gallery.webp')
