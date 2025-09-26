-- First, add credits column if it doesn't exist
ALTER TABLE users ADD COLUMN IF NOT EXISTS credits INTEGER DEFAULT 2 NOT NULL;

-- Update existing user with credits
UPDATE users 
SET credits = 2, email = COALESCE(email, 'user@example.com')
WHERE id = 'a819385f-274b-4f4b-ba52-686185c573cc';

-- If user doesn't exist, insert them
INSERT INTO users (id, email, credits, created_at, updated_at)
VALUES (
  'a819385f-274b-4f4b-ba52-686185c573cc', 
  'user@example.com', 
  2, 
  NOW(), 
  NOW()
) ON CONFLICT (id) DO UPDATE SET 
  credits = 2,
  email = COALESCE(users.email, 'user@example.com');

-- Create the deduct credits function if not exists
CREATE OR REPLACE FUNCTION deduct_user_credits(user_id UUID, amount INTEGER DEFAULT 1)
RETURNS TABLE(id UUID, email TEXT, name TEXT, credits INTEGER, created_at TIMESTAMP WITH TIME ZONE, updated_at TIMESTAMP WITH TIME ZONE)
LANGUAGE plpgsql
AS $$
BEGIN
  -- Check if user has enough credits
  IF (SELECT u.credits FROM users u WHERE u.id = user_id) < amount THEN
    RAISE EXCEPTION 'Insufficient credits';
  END IF;

  -- Deduct credits atomically and return updated user
  RETURN QUERY
  UPDATE users u 
  SET 
    credits = u.credits - amount,
    updated_at = TIMEZONE('utc'::text, NOW())
  WHERE u.id = user_id
  RETURNING u.id, u.email, u.name, u.credits, u.created_at, u.updated_at;
END;
$$;
