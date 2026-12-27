package kr.remerge.stylehub.seed.demo;

import java.util.List;
import java.util.Map;

// 공개 데모용 가상 데이터. 브랜드·회사·상품은 모두 실제와 무관하다.
public final class DemoCatalog {

    private DemoCatalog() {
    }

    public static final String PASSWORD = "demo1234";
    // 실제 회사·개인 도메인과 겹치지 않도록 데모 사이트가 쓰는 도메인만 쓴다
    public static final String EMAIL_DOMAIN = "stylehub-b2b.duckdns.org";
    public static final String DEMO_BUYER_EMAIL = "jisu.han@" + EMAIL_DOMAIN;
    public static final String DEMO_SELLER_EMAIL = "seoyeon.kim@" + EMAIL_DOMAIN;

    public record BrandDef(String brandName, String companyName, String emailId, String representative) {
        public String email() {
            return emailId + "@" + EMAIL_DOMAIN;
        }
    }

    public record BuyerDef(String companyName, String email, String userName) {
    }

    public record ItemDef(String subCategory, String name, String material, long price, int moq, String description,
                          List<String> variants) {
        ItemDef(String subCategory, String name, String material, long price, int moq, String description) {
            this(subCategory, name, material, price, moq, description, null);
        }
    }

    public record SubCategoryDef(String parent, List<String> names) {
    }

    public record CategoryDef(String name, String imageKey, String unit, List<String> sizes,
                              List<String> colors, List<String> brands, List<ItemDef> items) {
    }

    // 첫 번째 브랜드의 대표 계정이 데모 판매자 계정이 된다
    public static final List<BrandDef> BRANDS = List.of(
            new BrandDef("ATELIER ROWEN", "(주)로웬아뜰리에", "seoyeon.kim", "김서연"),
            new BrandDef("MONO DAILY", "모노데일리", "doyoon.park", "박도윤"),
            new BrandDef("HARU KNIT", "하루니트", "harin.lee", "이하린"),
            new BrandDef("NORD LAB", "(주)노드랩", "woojin.jung", "정우진"),
            new BrandDef("LUMEN", "루멘스튜디오", "yerin.choi", "최예린"),
            new BrandDef("SEOUL FORM", "서울폼", "jiho.han", "한지호"),
            new BrandDef("PLAIN & CO", "플레인앤코", "seojun.yoon", "윤서준"),
            new BrandDef("OBJECT 9", "오브젝트나인", "minseo.kang", "강민서"),
            new BrandDef("SOFT ARCHIVE", "소프트아카이브", "eunwoo.cho", "조은우"),
            new BrandDef("MARE STUDIO", "마레스튜디오", "sua.lim", "임수아")
    );

    // 첫 번째 바이어가 데모 구매자 계정이 된다
    public static final List<BuyerDef> BUYERS = List.of(
            new BuyerDef("(주)한결리테일", DEMO_BUYER_EMAIL, "한지수"),
            new BuyerDef("로컬셀렉트", "jiwon.seo@" + EMAIL_DOMAIN, "서지원"),
            new BuyerDef("온더룩", "taehee.moon@" + EMAIL_DOMAIN, "문태희")
    );

    private static final List<String> APPAREL_SIZES = List.of("S", "M", "L");
    private static final List<String> APPAREL_COLORS = List.of("블랙", "아이보리", "네이비", "베이지", "차콜");

    // 상품 사진(이미지 파일 이름) 속 색상. 첫 번째 색상 옵션으로 쓴다
    public static final Map<String, String> PHOTO_COLORS = Map.ofEntries(
            Map.entry("top-1", "화이트"), Map.entry("top-2", "스카이블루"), Map.entry("top-3", "아이보리"),
            Map.entry("top-4", "블랙"), Map.entry("top-5", "베이지"),
            Map.entry("bottom-1", "차콜"), Map.entry("bottom-2", "베이지"), Map.entry("bottom-3", "아이보리"),
            Map.entry("bottom-4", "연청"), Map.entry("bottom-5", "블랙"),
            Map.entry("dress-1", "네이비"), Map.entry("dress-2", "블랙"), Map.entry("dress-3", "세이지그린"),
            Map.entry("dress-4", "아이보리"), Map.entry("dress-5", "베이지 플라워"),
            Map.entry("outer-1", "카멜"), Map.entry("outer-2", "블랙"), Map.entry("outer-3", "베이지"),
            Map.entry("outer-4", "네이비"), Map.entry("outer-5", "라이트그레이"),
            Map.entry("knit-1", "오트밀"), Map.entry("knit-2", "네이비"), Map.entry("knit-3", "아이보리"),
            Map.entry("knit-4", "차콜"), Map.entry("knit-5", "핑크"),
            Map.entry("bag-1", "블랙"), Map.entry("bag-2", "내추럴"), Map.entry("bag-3", "브라운"),
            Map.entry("bag-4", "베이지"), Map.entry("bag-5", "다크브라운"),
            Map.entry("shoes-1", "화이트"), Map.entry("shoes-2", "블랙"), Map.entry("shoes-3", "브라운"),
            Map.entry("shoes-4", "베이지"), Map.entry("shoes-5", "블랙"),
            Map.entry("acc-1", "차콜"), Map.entry("acc-2", "카멜"), Map.entry("acc-3", "블랙"),
            Map.entry("acc-4", "골드"), Map.entry("acc-5", "브라운"),
            Map.entry("top-6", "블랙"), Map.entry("top-7", "화이트"), Map.entry("top-8", "멜란지그레이"),
            Map.entry("top-9", "네이비"), Map.entry("bottom-6", "진청"), Map.entry("bottom-7", "베이지"),
            Map.entry("bottom-8", "카키"), Map.entry("outer-6", "블랙"), Map.entry("shoes-6", "아이보리"),
            Map.entry("shoes-7", "브라운"), Map.entry("sport-1", "블랙"), Map.entry("sport-2", "차콜"),
            Map.entry("sport-3", "그레이")
    );

    public static final List<String> MAIN_CATEGORIES = List.of(
            "상의", "하의", "원피스/세트", "아우터", "이너/언더웨어", "스포츠/애슬레저", "액세서리", "신발"
    );

    // 프론트 판매자 상품 등록 화면의 중분류 id(9~41) 순서와 같다
    public static final List<SubCategoryDef> SUB_CATEGORIES = List.of(
            new SubCategoryDef("상의", List.of("티셔츠/탑", "블라우스/셔츠", "니트/스웨터", "후드/맨투맨", "재킷/블레이저")),
            new SubCategoryDef("하의", List.of("팬츠/슬랙스", "스커트", "진/데님", "레깅스", "반바지")),
            new SubCategoryDef("원피스/세트", List.of("원피스", "점프수트", "투피스세트")),
            new SubCategoryDef("아우터", List.of("코트", "재킷/점퍼", "가디건", "패딩")),
            new SubCategoryDef("이너/언더웨어", List.of("이너웨어", "속옷", "잠옷/홈웨어")),
            new SubCategoryDef("스포츠/애슬레저", List.of("스포츠탑", "스포츠레깅스", "트레이닝복", "스포츠세트")),
            new SubCategoryDef("액세서리", List.of("가방/백", "모자", "스카프/머플러", "벨트", "양말/타이즈")),
            new SubCategoryDef("신발", List.of("스니커즈", "부츠/앵클부츠", "플랫/로퍼", "힐/펌프스"))
    );

    public static final List<CategoryDef> CATEGORIES = List.of(
            new CategoryDef("상의", "top", "벌", APPAREL_SIZES, APPAREL_COLORS,
                    List.of("MONO DAILY", "PLAIN & CO", "ATELIER ROWEN"),
                    List.of(
                            new ItemDef("블라우스/셔츠", "코튼 오버핏 셔츠", "면 100%", 14500, 30, "여유 있는 품에 단단한 코튼 원단을 써서 사계절 내내 입기 좋은 셔츠입니다."),
                            new ItemDef("블라우스/셔츠", "스트라이프 버튼다운 셔츠", "면 100%", 16800, 30, "잔잔한 스트라이프로 오피스룩과 캐주얼에 모두 어울립니다."),
                            new ItemDef("블라우스/셔츠", "퍼프 슬리브 블라우스", "폴리에스터 100%", 24000, 20, "소매 퍼프 디테일로 단독으로 입어도 포인트가 되는 블라우스입니다."),
                            new ItemDef("티셔츠/탑", "베이직 크루넥 티셔츠", "면 100%", 7900, 50, "목 늘어남이 적은 립 넥 밴드를 쓴 기본 티셔츠입니다."),
                            new ItemDef("블라우스/셔츠", "린넨 반팔 셔츠", "린넨 55% 면 45%", 18900, 30, "통기성이 좋은 린넨 혼방 원단의 여름용 셔츠입니다."),
                            new ItemDef("티셔츠/탑", "슬리브리스 리브 탑", "면 95% 폴리우레탄 5%", 6900, 50, "몸에 적당히 붙는 골지 원단의 민소매 탑입니다."),
                            new ItemDef("티셔츠/탑", "코튼 그래픽 반팔 티셔츠", "면 100%", 9800, 50, "가슴에 작은 그래픽을 넣은 도톰한 반팔 티셔츠입니다."),
                            new ItemDef("후드/맨투맨", "기모 크루넥 맨투맨", "면 80% 폴리에스터 20%", 15800, 30, "안쪽 기모로 보온성을 높인 기본 맨투맨입니다."),
                            new ItemDef("후드/맨투맨", "코튼 후드 티셔츠", "면 100%", 19800, 30, "모자 형태가 잘 유지되는 두꺼운 코튼 후드입니다.")
                    )),
            new CategoryDef("하의", "bottom", "벌", APPAREL_SIZES, APPAREL_COLORS,
                    List.of("MONO DAILY", "NORD LAB", "LUMEN"),
                    List.of(
                            new ItemDef("팬츠/슬랙스", "스트레이트 울 슬랙스", "울 50% 폴리에스터 50%", 19500, 30, "구김이 적은 울 혼방 원단의 정장용 슬랙스입니다."),
                            new ItemDef("팬츠/슬랙스", "코튼 치노 팬츠", "면 97% 폴리우레탄 3%", 17900, 30, "약간의 신축성이 있어 활동하기 편한 치노 팬츠입니다."),
                            new ItemDef("팬츠/슬랙스", "와이드 코튼 트라우저", "면 100%", 20500, 30, "가볍고 부드러운 코튼으로 만든 와이드 트라우저입니다."),
                            new ItemDef("진/데님", "와이드 데님 팬츠", "면 98% 폴리우레탄 2%", 21800, 30, "허리부터 밑단까지 일자로 떨어지는 와이드 핏 데님입니다."),
                            new ItemDef("스커트", "플리츠 미디 스커트", "폴리에스터 100%", 18600, 30, "주름이 잘 유지되는 원단으로 만든 미디 길이 스커트입니다."),
                            new ItemDef("진/데님", "스트레이트 데님 팬츠", "면 99% 폴리우레탄 1%", 22500, 30, "허벅지부터 밑단까지 곧게 떨어지는 생지 데님입니다."),
                            new ItemDef("스커트", "A라인 미디 스커트", "면 100%", 17800, 30, "허리에서 밑단으로 자연스럽게 퍼지는 미디 스커트입니다."),
                            new ItemDef("반바지", "코튼 버뮤다 쇼츠", "면 100%", 13800, 30, "무릎 위 기장의 여름용 코튼 반바지입니다.")
                    )),
            new CategoryDef("원피스/세트", "dress", "벌", APPAREL_SIZES, APPAREL_COLORS,
                    List.of("LUMEN", "ATELIER ROWEN"),
                    List.of(
                            new ItemDef("원피스", "린넨 셔츠 원피스", "린넨 100%", 32000, 20, "허리 끈으로 실루엣을 조절할 수 있는 셔츠형 원피스입니다."),
                            new ItemDef("원피스", "새틴 슬립 원피스", "폴리에스터 100%", 28500, 20, "은은한 광택의 새틴 원단으로 레이어드하기 좋은 원피스입니다."),
                            new ItemDef("원피스", "플레어 미니 원피스", "면 60% 폴리에스터 40%", 26000, 20, "밑단이 퍼지는 플레어 라인의 미니 원피스입니다."),
                            new ItemDef("원피스", "롱슬리브 니트 원피스", "아크릴 70% 울 30%", 35000, 20, "몸에 붙지 않는 핏의 니트 원피스입니다."),
                            new ItemDef("원피스", "플라워 패턴 원피스", "레이온 100%", 29800, 20, "잔꽃 패턴의 가벼운 여름 원피스입니다.")
                    )),
            new CategoryDef("아우터", "outer", "벌", APPAREL_SIZES, APPAREL_COLORS,
                    List.of("ATELIER ROWEN", "NORD LAB"),
                    List.of(
                            new ItemDef("코트", "울 블렌드 싱글 코트", "울 70% 나일론 30%", 68000, 10, "어깨선이 자연스럽게 떨어지는 싱글 버튼 롱 코트입니다."),
                            new ItemDef("재킷/점퍼", "크롭 레더 자켓", "폴리우레탄 100%", 54000, 10, "짧은 기장으로 하의와 비율을 맞추기 좋은 레더 자켓입니다."),
                            new ItemDef("코트", "클래식 트렌치 코트", "면 65% 폴리에스터 35%", 72000, 10, "방풍 기능이 있는 클래식한 더블 트렌치 코트입니다."),
                            new ItemDef("재킷/블레이저", "싱글 테일러드 블레이저", "폴리에스터 70% 레이온 30%", 46000, 10, "정장과 캐주얼에 두루 입을 수 있는 싱글 블레이저입니다."),
                            new ItemDef("패딩", "숏 패딩 자켓", "나일론 100% 충전재 폴리에스터", 58000, 10, "가벼운 충전재를 쓴 짧은 기장의 패딩 자켓입니다."),
                            new ItemDef("패딩", "롱 덕다운 패딩", "나일론 100% 충전재 오리털 80% 깃털 20%", 98000, 10, "무릎까지 덮는 기장의 오리털 롱 패딩입니다.")
                    )),
            new CategoryDef("니트/스웨터", "knit", "벌", APPAREL_SIZES, APPAREL_COLORS,
                    List.of("HARU KNIT", "PLAIN & CO"),
                    List.of(
                            new ItemDef("니트/스웨터", "라운드넥 캐시미어 니트", "캐시미어 10% 울 90%", 32000, 20, "부드러운 캐시미어 혼방으로 만든 기본 라운드넥 니트입니다."),
                            new ItemDef("니트/스웨터", "케이블 니트 스웨터", "울 50% 아크릴 50%", 29000, 20, "굵은 꽈배기 패턴으로 보온성이 좋은 스웨터입니다."),
                            new ItemDef("가디건", "브이넥 니트 가디건", "면 60% 아크릴 40%", 27000, 20, "봄가을에 걸치기 좋은 가벼운 브이넥 가디건입니다."),
                            new ItemDef("니트/스웨터", "터틀넥 울 니트", "울 100%", 34000, 20, "목을 따뜻하게 감싸는 울 100% 터틀넥입니다."),
                            new ItemDef("니트/스웨터", "스퀘어넥 반팔 니트", "레이온 70% 나일론 30%", 19800, 20, "시원한 촉감의 원사로 만든 반팔 니트입니다.")
                    )),
            new CategoryDef("가방/백", "bag", "개", List.of("FREE"), List.of("블랙", "탄", "브라운", "베이지", "그레이"),
                    List.of("SEOUL FORM", "MARE STUDIO"),
                    List.of(
                            new ItemDef("가방/백", "레더 미니 숄더백", "소가죽", 27000, 10, "얇은 스트랩의 작은 숄더백으로 데일리로 들기 좋습니다."),
                            new ItemDef("가방/백", "캔버스 토트백", "면 캔버스", 12500, 20, "노트북이 들어가는 넉넉한 크기의 캔버스 토트백입니다."),
                            new ItemDef("가방/백", "레더 크로스백", "소가죽", 31000, 10, "길이 조절 스트랩이 달린 크로스백입니다."),
                            new ItemDef("가방/백", "나일론 백팩", "나일론 100%", 24000, 10, "가볍고 생활 방수가 되는 나일론 백팩입니다."),
                            new ItemDef("가방/백", "탑핸들 레더백", "소가죽", 38000, 10, "단단한 형태감의 탑핸들 가방입니다.")
                    )),
            new CategoryDef("신발", "shoes", "켤레", List.of("230", "240", "250"), List.of("블랙", "화이트", "브라운", "베이지", "그레이"),
                    List.of("SOFT ARCHIVE", "MARE STUDIO"),
                    List.of(
                            new ItemDef("스니커즈", "레더 로우탑 스니커즈", "소가죽", 33000, 10, "어디에나 어울리는 미니멀한 가죽 스니커즈입니다."),
                            new ItemDef("플랫/로퍼", "페니 로퍼", "소가죽", 36000, 10, "쿠션 인솔을 넣어 오래 신어도 편한 로퍼입니다."),
                            new ItemDef("부츠/앵클부츠", "스웨이드 앵클 부츠", "스웨이드", 42000, 10, "발목을 감싸는 기장의 스웨이드 부츠입니다."),
                            new ItemDef("플랫/로퍼", "스트랩 플랫 샌들", "인조가죽", 18500, 10, "가는 스트랩으로 발을 편하게 잡아 주는 샌들입니다."),
                            new ItemDef("플랫/로퍼", "메리제인 플랫", "인조가죽", 24500, 10, "스트랩 하나로 포인트를 준 메리제인 플랫슈즈입니다."),
                            new ItemDef("스니커즈", "캔버스 로우탑 스니커즈", "면 캔버스", 21000, 10, "가볍고 통기성이 좋은 캔버스 스니커즈입니다."),
                            new ItemDef("부츠/앵클부츠", "레더 첼시 부츠", "소가죽", 48000, 10, "옆면 밴드로 신고 벗기 편한 첼시 부츠입니다.")
                    )),
            new CategoryDef("액세서리", "acc", "개", List.of("FREE"), List.of("블랙", "그레이", "카멜", "아이보리", "브라운"),
                    List.of("OBJECT 9", "MARE STUDIO"),
                    List.of(
                            new ItemDef("모자", "골지 니트 비니", "아크릴 100%", 4800, 100, "신축성 좋은 골지 조직의 기본 비니입니다."),
                            new ItemDef("스카프/머플러", "울 머플러", "울 80% 나일론 20%", 15800, 30, "도톰한 두께의 울 혼방 머플러입니다."),
                            new ItemDef("모자", "울 볼캡", "울 60% 폴리에스터 40%", 9800, 50, "겨울용 울 혼방 원단의 볼캡입니다."),
                            new ItemDef("액세서리", "체인 목걸이", "황동 도금", 8900, 50, "얇은 체인으로 단독 또는 레이어드로 착용하기 좋습니다.",
                                    List.of("골드", "실버", "로즈골드", "골드 롱", "실버 롱")),
                            new ItemDef("벨트", "레더 벨트", "소가죽", 13500, 30, "기본 버클의 소가죽 벨트입니다.")
                    )),
            new CategoryDef("스포츠/애슬레저", "sport", "벌", APPAREL_SIZES, APPAREL_COLORS,
                    List.of("NORD LAB", "LUMEN"),
                    List.of(
                            new ItemDef("스포츠탑", "스포츠 브라탑", "나일론 80% 폴리우레탄 20%", 14500, 30, "흔들림을 잡아 주는 중간 지지력의 브라탑입니다."),
                            new ItemDef("스포츠레깅스", "하이웨이스트 레깅스", "나일론 75% 폴리우레탄 25%", 16800, 30, "허리를 높게 감싸 주는 비침 없는 레깅스입니다."),
                            new ItemDef("트레이닝복", "조거 트레이닝 팬츠", "폴리에스터 100%", 18900, 30, "밑단 밴딩으로 활동하기 편한 트레이닝 팬츠입니다.")
                    ))
    );
}
