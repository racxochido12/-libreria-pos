import { createClient } from '@supabase/supabase-js'

const supabaseUrl = "https://zwfaauewkokasckxlsdo.supabase.co"
const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp3ZmFhdWV3a29rYXNja3hsc2RvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMyNzExMTEsImV4cCI6MjA4ODg0NzExMX0.2EGeJEJ15gEH7uemKqr3AAclB-E1NB82sE6STwJvUYM"

export const supabase = createClient(supabaseUrl, supabaseKey)