ALTER TABLE exams
ADD COLUMN results_published_at TIMESTAMP NULL DEFAULT NULL
COMMENT '成绩发布时间'
AFTER published_at;