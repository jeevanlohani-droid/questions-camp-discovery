CREATE TABLE public.levels (
  number int PRIMARY KEY CHECK (number BETWEEN 1 AND 5),
  name text NOT NULL,
  color text NOT NULL
);
GRANT SELECT ON public.levels TO anon, authenticated;
GRANT ALL ON public.levels TO service_role;
ALTER TABLE public.levels ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads levels" ON public.levels FOR SELECT TO anon, authenticated USING (true);
INSERT INTO public.levels VALUES
 (1,'Curious Minds','#2D6B53'),(2,'Curious Explorers','#2E86AB'),(3,'Creative Thinkers','#8E5BA6'),
 (4,'Investigate & Create','#E08A1E'),(5,'Innovate & Lead','#C0392B');

CREATE TABLE public.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  summary text NOT NULL DEFAULT '',
  level_number int NOT NULL REFERENCES public.levels(number),
  level_color text NOT NULL,
  position int NOT NULL CHECK (position BETWEEN 1 AND 3),
  UNIQUE (level_number, position)
);
GRANT SELECT ON public.courses TO anon, authenticated;
GRANT ALL ON public.courses TO service_role;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads courses" ON public.courses FOR SELECT TO anon, authenticated USING (true);
INSERT INTO public.courses (slug,title,summary,level_number,level_color,position) VALUES
 ('wonder-lab','Wonder Lab','Asking great questions about the world around us.',1,'#2D6B53',1),
 ('story-sparks','Story Sparks','Building curiosity through stories, pictures and play.',1,'#2D6B53',2),
 ('nature-detectives','Nature Detectives','Observing plants, bugs and weather like a scientist.',1,'#2D6B53',3),
 ('map-makers','Map Makers','Exploring places, directions and how maps work.',2,'#2E86AB',1),
 ('how-things-work','How Things Work','Taking apart everyday objects to see what is inside.',2,'#2E86AB',2),
 ('number-quests','Number Quests','Puzzles and games that make maths an adventure.',2,'#2E86AB',3),
 ('invention-studio','Invention Studio','Sketching and prototyping simple inventions.',3,'#8E5BA6',1),
 ('creative-coding','Creative Coding','Making art, music and games with beginner code.',3,'#8E5BA6',2),
 ('design-thinking','Design Thinking','Solving real problems by empathising, ideating and testing.',3,'#8E5BA6',3),
 ('young-researchers','Young Researchers','Forming hypotheses and running fair experiments.',4,'#E08A1E',1),
 ('robotics-builders','Robotics Builders','Building and programming simple robots.',4,'#E08A1E',2),
 ('media-makers','Media Makers','Investigating topics and presenting them with video and podcasts.',4,'#E08A1E',3),
 ('change-makers','Change Makers','Designing a project that helps the local community.',5,'#C0392B',1),
 ('startup-sprint','Startup Sprint','Turning an idea into a pitch, plan and prototype.',5,'#C0392B',2),
 ('leadership-lab','Leadership Lab','Leading teams, mentoring younger learners and public speaking.',5,'#C0392B',3);

ALTER TABLE public.listings ADD COLUMN course_id uuid REFERENCES public.courses(id) ON DELETE SET NULL;
CREATE INDEX listings_course_idx ON public.listings (course_id);

CREATE TABLE public.course_completions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  completed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, course_id)
);
CREATE INDEX course_completions_course_idx ON public.course_completions (course_id);
GRANT SELECT ON public.course_completions TO authenticated;
GRANT ALL ON public.course_completions TO service_role;
ALTER TABLE public.course_completions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students read own completions" ON public.course_completions FOR SELECT TO authenticated USING ((select auth.uid()) = student_id);

ALTER TABLE public.profiles ADD COLUMN preview_role text NOT NULL DEFAULT 'parent' CHECK (preview_role IN ('parent','student','teacher','center','admin'));