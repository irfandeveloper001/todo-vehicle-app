-- Vehicle Management Dashboard - Supabase Setup
-- Run this SQL in your Supabase SQL Editor

-- Create vehicles table
CREATE TABLE vehicles (
    id BIGSERIAL PRIMARY KEY,
    make VARCHAR(100) NOT NULL,
    model VARCHAR(100) NOT NULL,
    year INTEGER NOT NULL CHECK (year > 1900),
    mileage INTEGER CHECK (mileage >= 5000 AND mileage <= 10000),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security (RLS)
ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;

-- Create policy for users to manage their own vehicles
CREATE POLICY "Users can manage their own vehicles" ON vehicles
    FOR ALL USING (auth.uid() = user_id);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for updated_at column
CREATE TRIGGER update_vehicles_updated_at 
    BEFORE UPDATE ON vehicles 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Create indexes for better performance
CREATE INDEX idx_vehicles_user_id ON vehicles(user_id);
CREATE INDEX idx_vehicles_created_at ON vehicles(created_at DESC);

-- Note: Sample data will be inserted by the application when users register
-- No sample data inserted here to avoid foreign key constraint errors

-- Grant necessary permissions
GRANT ALL ON vehicles TO authenticated;
GRANT USAGE ON SEQUENCE vehicles_id_seq TO authenticated; 