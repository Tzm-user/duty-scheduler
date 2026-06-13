-- 值班排表系统 - 数据库初始化
-- 执行方式: 在 Supabase SQL Editor 中粘贴执行

-- 1. 用户扩展信息表（角色区分教师/学生）
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('teacher', 'student')),
  student_id TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. 学生课表
CREATE TABLE IF NOT EXISTS course_schedules (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  weekday INT NOT NULL CHECK (weekday BETWEEN 0 AND 6), -- 0=周日, 1=周一...6=周六
  start_slot INT NOT NULL CHECK (start_slot BETWEEN 1 AND 4),
  end_slot INT NOT NULL CHECK (end_slot BETWEEN 1 AND 4),
  course_name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CHECK (start_slot <= end_slot),
  UNIQUE(user_id, weekday, start_slot)
);

-- 3. 值班时段定义（1天4次值班）
CREATE TABLE IF NOT EXISTS duty_slots (
  id SERIAL PRIMARY KEY,
  slot_number INT NOT NULL CHECK (slot_number BETWEEN 1 AND 4),
  slot_name TEXT NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL
);

INSERT INTO duty_slots (slot_number, slot_name, start_time, end_time) VALUES
  (1, '早班', '08:00', '10:00'),
  (2, '午班', '10:00', '12:00'),
  (3, '下午班', '14:00', '16:00'),
  (4, '晚班', '16:00', '18:00')
ON CONFLICT (id) DO NOTHING;

-- 4. 排班分配表
CREATE TABLE IF NOT EXISTS duty_assignments (
  id BIGSERIAL PRIMARY KEY,
  weekday INT NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  slot_number INT NOT NULL CHECK (slot_number BETWEEN 1 AND 4),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(weekday, slot_number, user_id)
);

-- 索引
CREATE INDEX IF NOT EXISTS idx_duty_weekday_slot ON duty_assignments(weekday, slot_number);
CREATE INDEX IF NOT EXISTS idx_duty_user ON duty_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_course_user ON course_schedules(user_id);

-- RLS 策略
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE course_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE duty_assignments ENABLE ROW LEVEL SECURITY;

-- profiles: 用户可读自己的，教师可读全部
CREATE POLICY "Users read own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Teachers read all profiles" ON profiles
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'teacher')
  );

CREATE POLICY "Users insert own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- course_schedules: 学生增删自己的，教师可读全部
CREATE POLICY "Students manage own courses" ON course_schedules
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Teachers read all courses" ON course_schedules
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'teacher')
  );

-- duty_assignments: 教师增删改，所有人可读
CREATE POLICY "Everyone read assignments" ON duty_assignments
  FOR SELECT USING (true);

CREATE POLICY "Teachers manage assignments" ON duty_assignments
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'teacher')
  );
