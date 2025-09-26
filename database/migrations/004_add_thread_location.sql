-- Add location column to threads table for Dinver AI chat
ALTER TABLE threads 
ADD COLUMN location JSONB;

-- Add comment to explain the location structure
COMMENT ON COLUMN threads.location IS 'Location data for Dinver AI threads: {latitude: number, longitude: number, cityName: string, address?: string}';

-- Create index for location queries (optional, for performance)
CREATE INDEX idx_threads_location ON threads USING GIN (location);
