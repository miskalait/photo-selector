// Create an API key in Google Cloud Console and restrict it to this website and
// the Google Drive API. Browser-side API keys are visible to visitors.
export const GOOGLE_DRIVE_API_KEY = 'AIzaSyB6qA7gnP850ulg7Daq7CW6UoQoZ3Uctto';

// Simple shared access gate. This value is shipped to every visitor, so it is
// only a convenience barrier and must not protect private photos or data.
// Replace CHANGE_ME with your chosen PIN before deployment. When changing the
// PIN later, also increment ACCESS_PIN_VERSION to expire existing tab sessions.
export const ACCESS_PIN = 'CHANGE_ME';
export const ACCESS_PIN_VERSION = '1';
