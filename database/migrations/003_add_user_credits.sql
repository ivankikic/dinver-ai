-- Add credits system to users table
ALTER TABLE users ADD COLUMN credits INTEGER DEFAULT 2 NOT NULL;

-- Create index for credits
CREATE INDEX idx_users_credits ON users(credits);

-- Add constraint to ensure credits can't be negative
ALTER TABLE users ADD CONSTRAINT check_credits_non_negative CHECK (credits >= 0);

-- Update existing users to have 2 credits
UPDATE users SET credits = 2 WHERE credits IS NULL;

-- Create function to safely deduct credits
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
