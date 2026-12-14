-- v1.4: additional content, preserves existing access and lessons.
ALTER TABLE lessons ADD COLUMN equipment_ua TEXT NOT NULL DEFAULT '';
ALTER TABLE lessons ADD COLUMN equipment_en TEXT NOT NULL DEFAULT '';
ALTER TABLE lessons ADD COLUMN equipment_fr TEXT NOT NULL DEFAULT '';
ALTER TABLE lessons ADD COLUMN bonus_ua TEXT NOT NULL DEFAULT '';
ALTER TABLE lessons ADD COLUMN bonus_en TEXT NOT NULL DEFAULT '';
ALTER TABLE lessons ADD COLUMN bonus_fr TEXT NOT NULL DEFAULT '';
ALTER TABLE lessons ADD COLUMN bonus_video_uid TEXT;
CREATE TABLE IF NOT EXISTS course_materials (
 id INTEGER PRIMARY KEY, section TEXT NOT NULL CHECK(section IN ('prep','library')), sort_order INTEGER NOT NULL,
 title_ua TEXT NOT NULL DEFAULT '',title_en TEXT NOT NULL DEFAULT '',title_fr TEXT NOT NULL DEFAULT '',
 text_ua TEXT NOT NULL DEFAULT '',text_en TEXT NOT NULL DEFAULT '',text_fr TEXT NOT NULL DEFAULT '',
 video_uid TEXT, published INTEGER NOT NULL DEFAULT 0 CHECK(published IN (0,1))
);
CREATE TABLE IF NOT EXISTS prep_progress (user_id TEXT NOT NULL, material_id INTEGER NOT NULL REFERENCES course_materials(id), completed_at INTEGER NOT NULL, PRIMARY KEY(user_id,material_id));
INSERT OR IGNORE INTO course_materials(id,section,sort_order,title_ua,title_en,title_fr,text_ua,text_en,text_fr,published) VALUES(1,'prep',1,'Почни звідси','Start here','Commencez ici','Вітаю! Тут зібрано підготовку до практики.','Welcome! Here is your preparation for practice.','Bienvenue ! Retrouvez ici la préparation à la pratique.',1);
INSERT OR IGNORE INTO course_materials(id,section,sort_order,title_ua,title_en,title_fr,text_ua,text_en,text_fr,published) VALUES(2,'prep',2,'Інвентар','Equipment','Matériel','Підготуй килимок і масажний рол. Інші предмети можна адаптувати залежно від вправ.','Prepare a mat and roller. Other equipment can be adapted to the exercise.','Préparez un tapis et un rouleau. Le reste peut être adapté selon les exercices.',1);
INSERT OR IGNORE INTO course_materials(id,section,sort_order,title_ua,title_en,title_fr,text_ua,text_en,text_fr,published) VALUES(3,'prep',3,'Перед стартом','Before you start','Avant de commencer','Підготуй зручне місце для занять. За бажанням зафіксуй початковий стан для себе.','Prepare a comfortable practice space. If you wish, record your starting point for yourself.','Préparez un espace confortable. Si vous le souhaitez, notez votre point de départ pour vous-même.',1);
INSERT OR IGNORE INTO course_materials(id,section,sort_order,title_ua,title_en,title_fr,text_ua,text_en,text_fr,published) VALUES(4,'prep',4,'Графік занять','Schedule','Calendrier','40 занять протягом 8 тижнів: 5 днів нових тренувань, 2 дні відпочинку. Доступ — 90 днів.','40 sessions over 8 weeks: 5 days of new sessions, 2 rest days. Access lasts 90 days.','40 séances en 8 semaines : 5 jours de nouvelles séances, 2 jours de repos. Accès pendant 90 jours.',1);
INSERT OR IGNORE INTO course_materials(id,section,sort_order,title_ua,title_en,title_fr,text_ua,text_en,text_fr,published) VALUES(5,'prep',5,'Діастаз','Diastasis','Diastasis','Матеріал готується. За наявності симптомів звернися до кваліфікованого фахівця для індивідуальної оцінки.','Material in preparation. If you have symptoms, seek an individual assessment from a qualified professional.','Contenu en préparation. En cas de symptômes, demandez une évaluation individuelle à un professionnel qualifié.',1);
INSERT OR IGNORE INTO course_materials(id,section,sort_order,title_ua,title_en,title_fr,text_ua,text_en,text_fr,published) VALUES(6,'prep',6,'Безпека','Safety','Sécurité','Рухайся в комфортному темпі. Якщо з’являється біль або незвичні симптоми, припини вправу та звернися за порадою.','Move at a comfortable pace. If you experience pain or unusual symptoms, stop and seek advice.','Bougez à un rythme confortable. En cas de douleur ou de symptômes inhabituels, arrêtez et demandez conseil.',1);
INSERT OR IGNORE INTO course_materials(id,section,sort_order,title_ua,title_en,title_fr,text_ua,text_en,text_fr,published) VALUES(7,'prep',7,'Протипоказання','Precautions','Précautions','Якщо маєш медичні обмеження, нещодавню операцію або пологи, узгодь початок практики з лікарем.','If you have medical restrictions, recent surgery or childbirth, check with your clinician before starting.','En cas de restrictions médicales, d’opération ou d’accouchement récent, consultez votre médecin avant de commencer.',1);
INSERT OR IGNORE INTO course_materials(id,section,sort_order,title_ua,title_en,title_fr,text_ua,text_en,text_fr,published) VALUES(8,'prep',8,'Підтримка','Support','Assistance','Якщо виникли запитання, напиши Доменіці через кнопку контакту.','If you have questions, contact Domenica using the contact button.','Si vous avez des questions, contactez Domenica via le bouton de contact.',1);
INSERT OR IGNORE INTO course_materials(id,section,sort_order,title_ua,published) VALUES(102,'library',102,'Діагностика діастазу та білої лінії живота (БЛЖ)',0);
INSERT OR IGNORE INTO course_materials(id,section,sort_order,title_ua,published) VALUES(103,'library',103,'Тейпування: діастаз, грижа',0);
INSERT OR IGNORE INTO course_materials(id,section,sort_order,title_ua,published) VALUES(104,'library',104,'Травлення та харчування',0);
INSERT OR IGNORE INTO course_materials(id,section,sort_order,title_ua,published) VALUES(105,'library',105,'М''язи тазового дну (МТД)',0);
INSERT OR IGNORE INTO course_materials(id,section,sort_order,title_ua,published) VALUES(106,'library',106,'Дихання',0);
INSERT OR IGNORE INTO course_materials(id,section,sort_order,title_ua,published) VALUES(107,'library',107,'Черевні маніпуляції',0);
INSERT OR IGNORE INTO course_materials(id,section,sort_order,title_ua,published) VALUES(108,'library',108,'Поперечний м''яз живота',0);
INSERT OR IGNORE INTO course_materials(id,section,sort_order,title_ua,published) VALUES(109,'library',109,'При варикозі та опущенні органів',0);
INSERT OR IGNORE INTO course_materials(id,section,sort_order,title_ua,published) VALUES(110,'library',110,'Вправи для МТД',0);
INSERT OR IGNORE INTO course_materials(id,section,sort_order,title_ua,published) VALUES(111,'library',111,'Як робити фото "До" /Відстеження свого результату',0);
INSERT OR IGNORE INTO course_materials(id,section,sort_order,title_ua,published) VALUES(112,'library',112,'Тариф з підтримкою',0);
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Вчимоcя дихати та рухатись' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN 'Дод. обладнання: ролл, м''ячі, ковдра.' ELSE equipment_ua END WHERE id=1;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Дихання та напруження' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN 'Дод.обладнання: пропс або фітнес мʼяч' ELSE equipment_ua END WHERE id=2;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Рухливість кульшового суглобу та ротація хребту' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN 'Дод.обладнання: ковдра та фітнес мʼяч' ELSE equipment_ua END WHERE id=3;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Контроль центру та контроль косих м.ж.' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN 'Дод.обладнання: ковдра' ELSE equipment_ua END WHERE id=4;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Ноги та МФР всього тіла' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN 'Обладнання: стіна та масажні мʼячі' ELSE equipment_ua END WHERE id=5;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Прес та хвилі хребтом' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN 'Дод.обладнання: пропс' ELSE equipment_ua END WHERE id=6;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Рухливість грудного відділу' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN 'Без додаткового обладнання' ELSE equipment_ua END WHERE id=7;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Рухлиий таз' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN 'Дод. обладнання: пропс та ролл' ELSE equipment_ua END WHERE id=8;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Багато про поперек' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN 'Дод.обладнання: фітнес мʼяч або скручена ковдра' ELSE equipment_ua END WHERE id=9;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Собака мордою вниз на корпус' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN 'Дод.обладнання' ELSE equipment_ua END WHERE id=10;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Контроль центру та уджаї' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN 'Дод.обладнання: ковдра' ELSE equipment_ua END WHERE id=11;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Стопи та корпус' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN 'Дод.обладнання: непотрібно' ELSE equipment_ua END WHERE id=12;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Статичні практики' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN 'Дод.обладнання: ковдра, фітнес мʼяч' ELSE equipment_ua END WHERE id=13;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Пупок від підлоги' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN 'Без дод.обладнання' ELSE equipment_ua END WHERE id=14;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Нейтраль та тренування стоячи' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN 'Дод.обладнання: стіна' ELSE equipment_ua END WHERE id=15;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Тренування з мʼячем' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN 'Дод.обладнання: мʼякий мʼяч' ELSE equipment_ua END WHERE id=16;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Кор та рухливість' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN 'Дод.обладнання: мʼякий мʼяч та ролл' ELSE equipment_ua END WHERE id=17;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Інертні рухи тренування біля стіни' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN 'Дод.обладнання: стіна' ELSE equipment_ua END WHERE id=18;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Тренування з немовлям' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN 'Дод.обладнання: немовля, іграшки, блискучі прикраси' ELSE equipment_ua END WHERE id=19;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Смаколики присідання' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN '' ELSE equipment_ua END WHERE id=20;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Хвилястко' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN 'Без дод.обладнання' ELSE equipment_ua END WHERE id=21;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Посилення' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN '' ELSE equipment_ua END WHERE id=22;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Рух по спіралі та безпечний прес' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN 'Дод.обладнання: нєма' ELSE equipment_ua END WHERE id=23;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Мʼяч + рол = control' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN 'Дод.обладнання: мʼяч, ролл' ELSE equipment_ua END WHERE id=24;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Кішка та практика з великими важелями' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN '' ELSE equipment_ua END WHERE id=25;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Тренування з мʼячем' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN 'Дод.обладнання: мʼяч' ELSE equipment_ua END WHERE id=26;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Розслаблення МТД' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN 'Дод.обладнання: немає' ELSE equipment_ua END WHERE id=27;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Чутливий поперек' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN '' ELSE equipment_ua END WHERE id=28;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Чутливість ніг та стоп' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN 'Дод. обладнання: бутилочка з водою або гантелька' ELSE equipment_ua END WHERE id=29;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Мʼяко та ефективно' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN '' ELSE equipment_ua END WHERE id=30;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Мобільність хребту з ролом' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN 'Дод. обладнання: рол' ELSE equipment_ua END WHERE id=31;
UPDATE lessons SET title_ua=CASE WHEN title_ua='' THEN 'Хрестець та кульшові суглоби - 2' ELSE title_ua END,equipment_ua=CASE WHEN equipment_ua='' THEN 'Без додаткового обладнання' ELSE equipment_ua END WHERE id=32;
