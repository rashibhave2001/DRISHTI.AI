-- Authentication and User Management Schema
-- This migration creates the core authentication tables

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table (base table for all user types)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(254) UNIQUE NOT NULL,
    phone VARCHAR(20),
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('citizen', 'officer', 'admin')),
    is_active BOOLEAN DEFAULT true,
    is_verified BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for users table
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_active ON users(is_active);

-- Citizens table (extends users for citizen-specific data)
CREATE TABLE IF NOT EXISTS citizens (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    verification_status VARCHAR(20) DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified')),
    report_count INTEGER DEFAULT 0,
    reputation INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for citizens table
CREATE INDEX IF NOT EXISTS idx_citizens_verification_status ON citizens(verification_status);
CREATE INDEX IF NOT EXISTS idx_citizens_reputation ON citizens(reputation);

-- Officers table (extends users for officer-specific data)
CREATE TABLE IF NOT EXISTS officers (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    badge_number VARCHAR(50) UNIQUE NOT NULL,
    department VARCHAR(100) NOT NULL,
    current_location JSONB, -- {latitude: number, longitude: number}
    on_duty_status BOOLEAN DEFAULT false,
    assigned_cases JSONB DEFAULT '[]'::jsonb, -- Array of case IDs
    mcp_channel_id VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for officers table
CREATE INDEX IF NOT EXISTS idx_officers_badge_number ON officers(badge_number);
CREATE INDEX IF NOT EXISTS idx_officers_department ON officers(department);
CREATE INDEX IF NOT EXISTS idx_officers_on_duty ON officers(on_duty_status);
CREATE INDEX IF NOT EXISTS idx_officers_location ON officers USING GIN(current_location);

-- Password reset tokens table (for future password reset functionality)
CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    used BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for password reset tokens
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user_id ON password_reset_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_expires_at ON password_reset_tokens(expires_at);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_used ON password_reset_tokens(used);

-- Login attempts table (for rate limiting and security monitoring)
CREATE TABLE IF NOT EXISTS login_attempts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(254),
    ip_address INET,
    user_agent TEXT,
    success BOOLEAN NOT NULL,
    failure_reason VARCHAR(100),
    attempted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for login attempts
CREATE INDEX IF NOT EXISTS idx_login_attempts_email ON login_attempts(email);
CREATE INDEX IF NOT EXISTS idx_login_attempts_ip ON login_attempts(ip_address);
CREATE INDEX IF NOT EXISTS idx_login_attempts_attempted_at ON login_attempts(attempted_at);

-- Refresh tokens table (for JWT refresh token management)
CREATE TABLE IF NOT EXISTS refresh_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    revoked BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for refresh tokens
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id ON refresh_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_expires_at ON refresh_tokens(expires_at);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_revoked ON refresh_tokens(revoked);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at columns
CREATE TRIGGER update_users_updated_at 
    BEFORE UPDATE ON users 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_citizens_updated_at 
    BEFORE UPDATE ON citizens 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_officers_updated_at 
    BEFORE UPDATE ON officers 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to ensure role consistency
CREATE OR REPLACE FUNCTION check_user_role_consistency()
RETURNS TRIGGER AS $$
BEGIN
    -- Check if user role matches the table being inserted into
    IF TG_TABLE_NAME = 'citizens' THEN
        IF (SELECT role FROM users WHERE id = NEW.user_id) != 'citizen' THEN
            RAISE EXCEPTION 'User role must be citizen for citizens table';
        END IF;
    ELSIF TG_TABLE_NAME = 'officers' THEN
        IF (SELECT role FROM users WHERE id = NEW.user_id) != 'officer' THEN
            RAISE EXCEPTION 'User role must be officer for officers table';
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for role consistency
CREATE TRIGGER check_citizen_role_consistency
    BEFORE INSERT OR UPDATE ON citizens
    FOR EACH ROW EXECUTE FUNCTION check_user_role_consistency();

CREATE TRIGGER check_officer_role_consistency
    BEFORE INSERT OR UPDATE ON officers
    FOR EACH ROW EXECUTE FUNCTION check_user_role_consistency();

-- Create a view for user profiles with role-specific data
CREATE OR REPLACE VIEW user_profiles AS
SELECT 
    u.id,
    u.email,
    u.phone,
    u.role,
    u.is_active,
    u.is_verified,
    u.created_at,
    u.updated_at,
    CASE 
        WHEN u.role = 'citizen' THEN 
            jsonb_build_object(
                'verification_status', c.verification_status,
                'report_count', c.report_count,
                'reputation', c.reputation
            )
        WHEN u.role = 'officer' THEN 
            jsonb_build_object(
                'badge_number', o.badge_number,
                'department', o.department,
                'current_location', o.current_location,
                'on_duty_status', o.on_duty_status,
                'assigned_cases', o.assigned_cases,
                'mcp_channel_id', o.mcp_channel_id
            )
        ELSE NULL
    END as role_data
FROM users u
LEFT JOIN citizens c ON u.id = c.user_id AND u.role = 'citizen'
LEFT JOIN officers o ON u.id = o.user_id AND u.role = 'officer';

-- Grant permissions (adjust as needed for your environment)
-- GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO drishti_app;
-- GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO drishti_app;