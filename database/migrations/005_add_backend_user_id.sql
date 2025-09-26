-- Add backend_user_id column to users table
ALTER TABLE users
ADD COLUMN backend_user_id UUID;

-- Add index for faster lookups
CREATE INDEX idx_users_backend_user_id ON users (backend_user_id);

-- Make backend_user_id unique
ALTER TABLE users
ADD CONSTRAINT unique_backend_user_id UNIQUE (backend_user_id);
