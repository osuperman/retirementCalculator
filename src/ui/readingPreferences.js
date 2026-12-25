export const readingKey='retirement-reading-v1';
export const defaultReading={size:'standard',contrast:false,space:false,simple:false};

export function readPreferences(storage) {
  try {
    const saved=JSON.parse((storage ?? window.localStorage).getItem(readingKey));
    if (!saved) return defaultReading;
    return {
      size:['large','extra'].includes(saved.size)?saved.size:'standard',
      contrast:saved.contrast===true,space:saved.space===true,simple:saved.simple===true,
    };
  } catch { return defaultReading; }
}
