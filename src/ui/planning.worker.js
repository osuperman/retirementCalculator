import { comparePlans } from './planning.js'

self.onmessage = ({ data }) => {
  try {
    self.postMessage({ rows: comparePlans(data.inputs, data.options) })
  } catch (error) {
    self.postMessage({ error: error.message })
  }
}
