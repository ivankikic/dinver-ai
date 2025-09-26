-- Add thread_id column to threads table to store backend thread ID
ALTER TABLE threads
ADD COLUMN thread_id VARCHAR(255);

-- Optional: Add an index for better performance when querying by thread_id
CREATE INDEX idx_threads_thread_id ON threads (thread_id);
