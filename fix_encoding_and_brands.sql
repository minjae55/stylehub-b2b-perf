UPDATE products SET product_name = CONCAT(
  ELT(FLOOR(RAND()*8)+1,'오버사이즈','슬림핏','루즈핏','레귤러핏','베이직','캐주얼','크롭','스탠다드'),' ',
  ELT(FLOOR(RAND()*4)+1,'크루넥','브이넥','라운드넥','오버핏'),' ',
  ELT(FLOOR(RAND()*5)+1,'티셔츠','탱크탑','슬리브리스','후드티','맨투맨')
) WHERE category_id = 161;

UPDATE products SET product_name = CONCAT(
  ELT(FLOOR(RAND()*6)+1,'하이웨스트','로우웨스트','스트레이트','와이드','테이퍼드','슬림'),' ',
  ELT(FLOOR(RAND()*5)+1,'팬츠','슬랙스','조거팬츠','카고팬츠','숏팬츠')
) WHERE category_id = 162;

UPDATE products SET product_name = CONCAT(
  ELT(FLOOR(RAND()*5)+1,'롱','숏','오버사이즈','슬림핏','루즈핏'),' ',
  ELT(FLOOR(RAND()*5)+1,'자켓','코트','패딩','바람막이','블레이저')
) WHERE category_id = 163;

UPDATE products SET product_name = CONCAT(
  ELT(FLOOR(RAND()*5)+1,'A라인','플레어','슬림','미니','맥시'),' ',
  ELT(FLOOR(RAND()*4)+1,'원피스','셔츠원피스','니트원피스','랩원피스')
) WHERE category_id = 164;

UPDATE products SET product_name = CONCAT(
  ELT(FLOOR(RAND()*5)+1,'플리츠','A라인','랩','미니','미디'),' ',
  ELT(FLOOR(RAND()*3)+1,'스커트','롱스커트','미니스커트')
) WHERE category_id = 165;

UPDATE products SET product_name = CONCAT(
  ELT(FLOOR(RAND()*4)+1,'크루넥','브이넥','터틀넥','라운드넥'),' ',
  ELT(FLOOR(RAND()*4)+1,'니트','스웨터','가디건','베스트')
) WHERE category_id = 166;

UPDATE products SET product_name = CONCAT(
  ELT(FLOOR(RAND()*4)+1,'스트라이프','체크','솔리드','플로럴'),' ',
  ELT(FLOOR(RAND()*3)+1,'셔츠','블라우스','남방')
) WHERE category_id = 167;

UPDATE products SET product_name = CONCAT(
  ELT(FLOOR(RAND()*4)+1,'스트레이트','부츠컷','스키니','와이드'),' ',
  ELT(FLOOR(RAND()*4)+1,'데님팬츠','청바지','데님자켓','데님스커트')
) WHERE category_id = 168;

UPDATE products SET product_name = CONCAT(
  ELT(FLOOR(RAND()*3)+1,'스포티','캐주얼','베이직'),' ',
  ELT(FLOOR(RAND()*4)+1,'트레이닝세트','조거팬츠','후드집업','스웨트팬츠')
) WHERE category_id = 169;

UPDATE products SET product_name = CONCAT(
  ELT(FLOOR(RAND()*3)+1,'심플','베이직','레이스'),' ',
  ELT(FLOOR(RAND()*3)+1,'이너티','캐미솔','슬립')
) WHERE category_id = 170;

UPDATE products SET product_name = CONCAT(
  ELT(FLOOR(RAND()*3)+1,'코튼','극세사','린넨'),' ',
  ELT(FLOOR(RAND()*3)+1,'잠옷세트','파자마','홈웨어세트')
) WHERE category_id = 171;

UPDATE products SET product_name = CONCAT(
  ELT(FLOOR(RAND()*3)+1,'캐주얼','클래식','스포티'),' ',
  ELT(FLOOR(RAND()*5)+1,'스니커즈','로퍼','샌들','부츠','플랫슈즈')
) WHERE category_id = 172;

UPDATE products SET product_name = CONCAT(
  ELT(FLOOR(RAND()*3)+1,'미니','라지','스탠다드'),' ',
  ELT(FLOOR(RAND()*4)+1,'토트백','크로스백','백팩','클러치')
) WHERE category_id = 173;

UPDATE products SET product_name = CONCAT(
  ELT(FLOOR(RAND()*3)+1,'심플','빈티지','미니멀'),' ',
  ELT(FLOOR(RAND()*4)+1,'헤어핀','브로치','이어링','목걸이')
) WHERE category_id = 174;

UPDATE products SET product_name = CONCAT(
  ELT(FLOOR(RAND()*3)+1,'캐주얼','클래식','스포티'),' ',
  ELT(FLOOR(RAND()*4)+1,'버킷햇','볼캡','비니','페도라')
) WHERE category_id = 175;

UPDATE products SET product_name = CONCAT(
  ELT(FLOOR(RAND()*3)+1,'코튼','패턴','베이직'),' ',
  ELT(FLOOR(RAND()*3)+1,'양말세트','니삭스','발목양말')
) WHERE category_id = 176;

UPDATE products SET product_name = CONCAT(
  ELT(FLOOR(RAND()*3)+1,'울','실크','캐시미어'),' ',
  ELT(FLOOR(RAND()*3)+1,'스카프','머플러','숄')
) WHERE category_id = 177;

UPDATE products SET product_name = CONCAT(
  ELT(FLOOR(RAND()*3)+1,'클래식','캐주얼','빈티지'),' ',
  ELT(FLOOR(RAND()*3)+1,'가죽벨트','체인벨트','캔버스벨트')
) WHERE category_id = 178;

UPDATE products SET product_name = CONCAT(
  ELT(FLOOR(RAND()*3)+1,'심플','빈티지','미니멀'),' ',
  ELT(FLOOR(RAND()*4)+1,'반지','팔찌','목걸이','귀걸이')
) WHERE category_id = 179;

UPDATE products SET product_name = CONCAT(
  ELT(FLOOR(RAND()*3)+1,'심플','베이직','레이스'),' ',
  ELT(FLOOR(RAND()*3)+1,'브라','팬티','언더웨어세트')
) WHERE category_id = 180;

UPDATE companies SET name = CONCAT(
  ELT(FLOOR(RAND()*14)+1,'동대문','트렌드','프리미엄','어반','내추럴','모던','뉴웨이브','베이직','시그니처','글로우','소울','에이블','청담','한강'),
  ELT(FLOOR(RAND()*6)+1,'패션','어패럴','스타일','컬렉션','디자인','무역'),
  ELT(FLOOR(RAND()*4)+1,'','(주)',' 코리아',' 컴퍼니')
);
