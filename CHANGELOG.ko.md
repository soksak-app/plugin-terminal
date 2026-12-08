# 변경 기록

- P284: `e2e`의 window check가 check shell의 Windows 형식을 가진다. `e2e/check-shell.cmd`는 command interpreter를 prompt `check>`로 시작하고, POSIX shell 명령을 입력하는 check는 Windows에서 그 이유로 건너뛴다.
- P283: test와 검사가 Windows에서 돈다. 모든 checkout은 LF 줄 끝을 가지고, `make check-timers`는 거기서 timer를 검사한다. 전에는 검사 없이 통과했다.
- P282: 버전은 0.0.68이다. P281을 담고, VT sidecar 0.0.55와 core 0.0.63을 요구한다.
- P281: plugin은 open 요청의 `browser`를 받고 실행 중인 session에서 영역이 숨겨진 page의 open에 `session` event로 답하는 첫 release인 VT sidecar `^0.0.55`를 요구한다. `^0.0.54`가 받아들인 0.0.54에서는 session의 주소가 시스템 브라우저로 갔고, 숨겨진 동안 다시 붙은 page는 크기 24와 80을 유지했다.
- P274: main push는 검사만 실행한다. 사람이 `gh workflow run release.yml -R soksak-app/plugin-terminal --ref main`으로 release를 시작한다.
- P272: 공유 program status case 사본은 현재 core 파일이고, 각 case는 `terminal.program-state`를 그 `program`과 비교한다(core F1876).
- P271: `terminal.session`의 `rows`와 `cols`는 페이지가 적용하는 각 화면의 크기를 따르므로, 영역이 숨겨진 동안 실행 중인 세션에 다시 붙은 페이지도 24와 80이 아니라 그 세션의 크기를 말한다.
- P264: 버전은 0.0.67이다. 완료된 ID P263, P265, P266, P267을 담고, VT sidecar 0.0.54와 core 0.0.63을 요구한다.
- P267: 끝난 session의 안내와 tab 동작의 막대는 terminal 위의 띠이고, 보이는 동안 terminal 영역은 그 아래에서 시작하므로 화면의 어느 행도 덮지 않는다. 전에는 오른쪽 위에서 첫 행들을 덮었다.
- P266: page는 끝난 session의 surface를 마지막 화면과 함께 지키는 VT sidecar `^0.0.54`를 요구한다. 각 `state`의 `ended`를 `exited`로, 답 `sessionEnded`를 끝으로 읽고, `terminal.session.restart`는 그 surface에서 `open {restart: true}`로 다음 session을 시작한다. 전에는 끝난 tab이 숨겼다 보이거나 크기가 바뀐 뒤 아무것도 그리지 않았고, application을 다시 시작한 뒤 모든 요청을 거부했다.
- P265: session이 끝난 tab은 화면을 지키고 터미널 위에 `세션이 끝났습니다`를, 자기 session의 tab이면 버튼 `다시 시작`을 보인다. 끝남은 오류를 보이지 않고, 사람의 입력은 버리며, 호출자의 입력은 `the session of this tab has ended`로 거부한다. 전에는 소유 session의 tab이 session 식별자를 담은 토스트를 보였다.
- P263: `terminal.session.restart {program?, args?, directory?}`, 소유 session의 tab이면 `{session}`은 session이 끝난 tab에서 같은 tab으로 새 session을 시작한다. launch를 tab parameter에 담고, 끝난 surface를 닫고, tab의 role을 새 프로그램에 다시 주며, 새 session이 열릴 때 답한다([tab launch](docs/spec/tab-launch.ko.md)). page가 시작하기 전에 session이 끝난 surface에 대한 sidecar의 답은 page의 session을 끝낸다. 전에는 그 답을 `exited` false인 오류로 보였다.
- P262: version은 0.0.66이다. 완료된 ID P261을 release하고, VT sidecar 0.0.53을 요구하며, 0.0.65처럼 core 0.0.63을 요구한다.
- P261: `terminal.session`의 `alternate`는 탭의 영역이 frame을 그리지 않는 동안에도 엔진이 보이는 화면을 따른다. 페이지는 사이드카가 상태를 바꾸는 출력마다 보내는 `alternate` 이벤트를 적용하고, `@soksak/sidecar-vt-alacritty` `^0.0.53`을 요구한다. 전에는 가려진 창이나 숨은 탭의 claude나 codex 탭이 `active: false`를 보고했다.
- P260: 시험과 기록은 helper `createMockSidecar`, `mockExpose`, `MockResizeObserver`처럼 시험의 대역을 mock이라 부르고, 추적되는 파일이 그 대역을 다른 단어로 이름 짓거나 가지면 `test/vocabulary.test.mjs`가 실패한다. 출하되는 파일은 바뀌지 않는다.
- P259: version은 0.0.65이다. 완료된 ID P258을 release하고, 0.0.64처럼 core 0.0.63을 요구한다.
- P258: `terminal.screen.rows`의 평문은 `core.session.read`의 행처럼 빈 셀마다 제 열에 공백을 둔다. 글자가 없는 셀은 공백으로 읽히고, 넓은 글자 뒤의 폭 0 셀은 아무것도 더하지 않으며, 행 끝의 빈칸은 빠진다. 전에는 `❯ 1. Apple`을 보이는 행이 `❯1.Apple`로 읽혔다.
- P257: version은 0.0.64이다. 완료된 ID P256을 release하고, 0.0.63처럼 core 0.0.63을 요구한다.
- P256: 탭 동작의 누름은 부르지 않고 게시한다. `terminal.action.set {tab, id, label, owner}`는 명령과 params 대신 owner plugin을 부르고, `terminal.action.run {tab, id}`는 누름 `{tab, id, owner, seq, at}`를 새 status `terminal.actions` `{actions, presses, sequence}`에 기록한다. 그 status는 빈틈 없는 순번으로 마지막 누름 32개를 가지며, owner는 그것을 따라가 반응한다. `core.plugins`가 owner를 loaded로 더 나열하지 않으면 탭은 그 owner의 동작을 없앤다([탭 동작](docs/spec/tab-actions.ko.md)).
- P255: version은 0.0.63이다. 완료된 ID P254를 release하고, 0.0.62처럼 core 0.0.63을 요구한다.
- P254: `terminal.action.set {tab, id, label, command, params?}`, `terminal.action.clear {tab, id}`, `terminal.action.run {tab, id}`가 다른 plugin이 terminal 탭에 건 동작을 가지며, 동작은 terminal 위 overlay `actions`에 element `terminal.action`의 버튼으로 보인다. 누름은 view 호출로 부른 명령을 params와 탭으로 실행한다. 동작의 owner는 명령 이름의 owner이며, `core.plugins`가 owner를 loaded로 더 나열하지 않으면 탭은 그 owner의 동작을 없앤다([탭 동작](docs/spec/tab-actions.ko.md)).
- P253: version은 0.0.62이고, `engines.soksak` 범위는 `terminal.session.stage`가 secret으로 단 parameter를 sok이 설치하는 첫 core release인 `^0.0.63`이다.
- P238: `plugin.json`이 plugin category `terminal`을 선언하고, plugin API와 window check pin이 core 0.0.61을 가리킨다.
- P252: version은 0.0.61이며 core 0.0.61(P251)을 요구한다. 완료된 ID P116, P157-1, P170, P173, P227, P239, P240, P241, P242, P243, P245, P246, P248, P249, P250, P251을 release한다.
- P251: `engines.soksak`은 `^0.0.61`이다. 이는 `plugin.json`의 `maker` member를 읽는 첫 core release이며, core 0.0.60은 알 수 없는 member를 거절한다. 호환성 문서와 core-version 시험이 이 범위를 기술한다. `@soksak/plugin-api`와 `@soksak/window-check`의 pin은 core 0.0.61이 공개될 때까지 0.0.51에 머문다(P238).
- P250: 키보드 시험의 focus 검사는 project home 화면을 기다리고, core main이 선언한 `core.project.activate`로 프로젝트를 다시 연다.
- P249: window check의 install fixture가 registry build의 GitHub releases API를 kit github-stub으로 제공한다. import에는 kit 0.0.20이 필요하며, plugin pin은 release 때 0.0.20으로 올라간다.
- P248: 문서의 core link와 키보드 시험의 focus 검사가 core를 따른다. 시험은 열린 상태와 닫힌 상태를 `core.settings-tab`에서 기다리고, 문서 link는 GitHub의 core를 가리킨다.
- P247: `make check-app`은 `e2e/terminal.test.mjs`의 window 검사를 mygo application의 local build(SOK 옆의 SOKSAK_BINARY_MYGO, SOKSAK_APP=mygo)로 실행한다. terminal은 `e2e/fixtures/install.mjs`가 sok으로 일회용 configuration 폴더에 설치하고, 검사는 일회용 HOME에서 실행된다.
- P163: alternate screen 규칙의 실제 view page 시험(`test/terminal-alternate-scrollbar.test.mjs`)은 alternate screen이 켜진 동안 track을 숨기고, wheel을 scroll 작업으로 보내며, primary track이 최신 출력에서 돌아오는 것을 확인한다. 구현을 바꾸지 않은 상태에서 통과한다. page가 이미 규칙을 따르므로 구현은 바꾸지 않았다. Mutation Red: track을 숨기지 않게 하면 시험이 실패한다.
- P141: 끌기 가장자리와 클릭 시험을 `test/terminal-pointer-selection.test.mjs`에서 실제 view page로 돌린다. 포인터 capture와 hasPointerCapture 같은 browser 입력은 한 helper에서 흉내낸다. `test/terminal.test.mjs`의 가짜 view와 가짜 sidecar 시험은 지운다. Red: page의 overflow를 0으로 하면 8개 중 3개가 실패한다. Green: 8개 모두 통과한다.
- P246: package.json의 repository 필드는 registry가 요구하는 https://github.com/soksak-app/plugin-terminal 형식이다.
- P245: `make create-dev-links`는 `@soksak/plugin-api`를 core의 개발 사본에 연결해서, 로컬 batch의 `make check`와 `make pack`이 현재 plugin 계약을 읽는다. `events.json`은 page가 내보내지만 catalog에 없던 `plugin.terminal.session.ended`를 선언한다.
- P136: `terminal.session`은 테마의 선택 색 token인 `selectionColor`를 선언한다. 이 값은 page가 theme 연산과 함께 보낸다. Red: 재연결 시험이 없는 field에서 실패했다. Green: `test/terminal.test.mjs`와 `test/manifest.test.mjs`가 386 of 386 통과한다.
- P136: `terminal.session`의 테마 배경은 새 field `themeBackground`다. 이전에는 배경 작업 목록을 담는 `background`에 저장되어 processes event마다 덮어써졌다. theme event는 `themeBackground`를 설정하고 processes event는 이를 바꾸지 않는다. Red: `test/terminal.test.mjs`의 테마 배경 시험이 없는 field에서 실패했다. Green: 그 파일과 `test/manifest.test.mjs`가 386 of 386 통과한다.

- P141-1-3-1-3: wheel scroll 시험과 wheel trace 시험을 실제 view page에서 `test/terminal-pointer-selection.test.mjs`로 돌리고, `test/terminal.test.mjs`에서 옮긴다. 옛 wheel 시험의 scrollback 상태 확인은 옮기지 않는다. page의 screen 메시지는 전체 screen frame과 cursor caret이 필요하며, 이는 screen과 cursor 계열에 속한다. trace 시험은 page가 0 줄 수를 음의 0으로 저장하므로 기록된 사건을 JSON 직렬화 후 비교한다. Red: scroll 송신의 shift 값을 바꾸면 wheel 시험이 실패하고, trace 줄 수를 0으로 바꾸면 trace 시험이 실패한다. Green: 포인터 시험 파일이 4 of 4 통과하고, terminal, region, 포인터 시험 파일은 합쳐서 410 of 410 통과한다.
- P242: P240 의 설정 선언 이후 단위 테스트가 다시 통과한다. 테스트는 선언된 항목의 기본값과 `min`/`max` 를 읽고, 가짜 페이지는 이벤트 대상이며, 세션 핸들의 페이지 종료 처리는 `startTerminal` 의 window 를 쓰고, `ui/session-handles.js` 는 `package.json` `files` 에 선언된다.
- P243: terminal 테스트는 startTerminal에 손으로 만든 이벤트 대상 객체 대신 jsdom의 실제 DOM window를 준다. 페이지 종료 테스트는 그 window에 pagehide를 보낸다.
- P244: terminal events는 쓰는 필드(program 또는 shell, 인자, 환경 개수, directory)를 가진 `session.open`과 record `session.handle.expired`를 선언한다.
- P241: `deferred: true`로 연 탭은 page 로드 시 세션을 시작하지 않는다. 탭 page의 `terminal.session.stage {variables}`는 변수를 page 메모리에 두고 핸들을 돌려주며, 같은 page의 `terminal.session.start {handle}`는 핸들을 한 번 리딤하고 변수를 `env`로 세션을 연다. 변수는 secret 매개변수로 선언되며, open 기록은 개수만 담는다. 시작 매개변수 `handle`은 제거되었고, 받은 탭은 거부된다. page는 리딤한 변수를 재연결을 위해 보관하며, 표면이 닫히거나 page가 언로드되면 지운다.
- P136: window check 가 기본 실행의 emulated input 으로 terminal 을 구동한다. core F756 이 real-input tier 를 제거해서 `e2e/real` 의 real-input check 와 `test-app-real` target 을 제거했다. frame 픽셀을 읽는 check 는 helper(`frames`, `pixel`, `readFrame`, `cropViewPixels`)와 함께 제거했다. window-check 0.0.51 이 이들을 더 export 하지 않기 때문이다(core F746). process check 는 `process-group.mjs` 의 `processTable` 로 pid 에 따라 terminal service 와 그 child 를 읽고, table 이 command 를 갖지 않으므로 command line 일치를 쓰지 않는다. frame 기하 benchmark 는 helper 와 함께 제거했다. P230: pointer trace 를 켠 drag 선택 check 를 `e2e/terminal.test.mjs` 에 추가했다.
- P141-1-3-1-3: pointerdown focus 시험과 끌기 선택 전체 gesture 시험을 실제 view page에서 `test/terminal-pointer-selection.test.mjs`로 돌리고, `test/terminal.test.mjs`에서 옮긴다. jsdom에는 layout과 pointer capture가 없어서, 시험은 terminal element에 800 x 600 CSS 픽셀의 view 사각형과 pointer id를 기록하는 capture를 준다. 이를 읽는 page 코드는 바뀌지 않는다. Red: pointerdown 처리가 기본 동작을 막지 않게 하면 focus 시험이 실패하고, mouse up을 move로 보내면 끌기 시험이 실패한다. Green: 포인터 시험 파일이 2 of 2 통과하고, terminal, region, 포인터 시험 파일은 합쳐서 410 of 410 통과한다.
- P141-1-3-1-2: composition 생성 전에 발행된 입력 시험(생성 응답 전에 보낸 입력이 세션에 도달함)을 실제 view page에서 `test/terminal-region-input.test.mjs`로 돌리고, view fixture의 `create` 옵션을 쓴다. `test/terminal.test.mjs`에서 옮긴다. Red: region이 붙기 전 입력을 page가 버리게 하면 이 시험이 실패한다(1 fail, 40 pass). Green: region 시험 파일이 41 of 41 통과하고, terminal과 region 시험 파일은 합쳐서 410 of 410 통과한다. 세션 시험은 P141-1-3-1-1 아래에서 추적한다.
- P141-1-3-1-2: native image 오류 시험(이후 session state 갱신 뒤에도 오류가 보임)을 실제 view page에서 `test/terminal-region-input.test.mjs`로 돌리고, `test/terminal.test.mjs`에서 옮긴다. Red: `ui/terminal.js`의 native image 오류 문구를 바꾸면 이 시험이 실패한다(1 fail, 39 pass). Green: region 시험 파일이 40 of 40 통과하고, terminal과 region 시험 파일은 합쳐서 410 of 410 통과한다.
- P141-1-3-1-2: native 입력 한 거래의 trace 시험(`ime` 기록의 action, preedit, cid)을 실제 view page에서 `test/terminal-region-input.test.mjs`로 돌리고, `test/terminal.test.mjs`에서 옮긴다. Red: `ui/terminal.js`의 `native-input` trace 기록을 지우면 이 시험이 실패한다(1 fail, 38 pass). Green: region 시험 파일이 39 of 39 통과하고, terminal과 region 시험 파일은 합쳐서 410 of 410 통과한다.
- P141-1-3-1-2: region cid 시험(region 사건의 cid가 보내기에 전달됨, 세션을 기다린 입력의 cid, cid 목록이 아닌 값의 거절, input과 send 사건의 cid)을 실제 view page에서 `test/terminal-region-input.test.mjs`로 돌리고, `test/terminal.test.mjs`에서 옮긴다. 사건의 cid는 view fixture의 page 로그 기록에서 읽는다. Red: `ui/terminal.js`에서 native 입력 enqueue의 cid를 빼면 region 시험 4개가 실패하며, 그중 3개는 cid 시험이다. Green: region 시험 파일이 38 of 38 통과하고, terminal과 region 시험 파일은 합쳐서 410 of 410 통과한다.
- P141-1-3-1-2: region paste, copy, 알 수 없는 action 시험을 실제 view page에서 `test/terminal-region-input.test.mjs`로 돌리고, `test/terminal.test.mjs`에서 옮긴다. paste 시험의 clipboard 읽기 응답은 view fixture로 준비한다. Red: `ui/terminal.js`의 세 임시 mutation(paste operation 문구, clipboard 쓰기, 알 수 없는 action 문구)이 각각 자기 시험을 실패시킨다. Green: region 시험 파일이 34 of 34 통과하고, terminal과 region 시험 파일은 합쳐서 410 of 410 통과한다.
- P141-1-3-1-2: 수정 키 시험(세션 open 전후에 보내짐)과 현재 preedit을 가진 `terminal.input` 명령 시험을 실제 view page에서 `test/terminal-region-input.test.mjs`로 돌리고, `test/terminal.test.mjs`에서 옮긴다. Red: `ui/terminal.js`의 input 전송에서 actions를 빼면 두 시험이 모두 실패한다(region 시험 중 16개가 실패, 두 새 시험 포함). Green: region 시험 파일이 31 of 31 통과하고, terminal과 region 시험 파일은 합쳐서 410 of 410 통과한다.
- P141-1-3-1-2: IME trace 시험(native-input 항목, 순서, 용량 초과)과 native focus 거래 시험(caret을 옮기지 않는 focus action)을 실제 view page에서 `test/terminal-region-input.test.mjs`로 돌리고, `test/terminal.test.mjs`에서 옮긴다. Red: `ui/terminal.js`에서 `native-input` 알림을 지우면 IME trace 시험이 실패한다(1 fail, 28 pass). focus 시험은 시도한 모든 mutation에서 통과하므로 자체 Red가 없다. Green: region 시험 파일이 29 of 29 통과하고, terminal과 region 시험 파일은 합쳐서 410 of 410 통과한다.
- P141-1-3-1-2: 확정된 marked text 시험, 순서대로 된 `terminal.compose.update` 시험, 잘못된 범위 거절 시험을 실제 view page에서 `test/terminal-region-input.test.mjs`로 돌리고, `test/terminal.test.mjs`에서 옮긴다. Red: `ui/terminal.js`에서 `terminal.compose.update`의 apply 호출을 멈추면 순서대로 된 갱신 시험이 실패한다(1 fail, 26 pass). 확정 marked text 시험은 두 compose 상태 mutation 모두에서 통과하므로 자체 Red가 없다. Green: region 시험 파일이 27 of 27 통과하고, terminal과 region 시험 파일은 합쳐서 410 of 410 통과한다.
- P141-1-3-1-2: native compose 시험(정확한 UTF-16 markedRange와 명시적 null, 누락되거나 텍스트 밖인 markedRange의 거절, 각각 subtest)을 실제 view page에서 `test/terminal-region-input.test.mjs`로 돌리고, `test/terminal.test.mjs`에서 옮긴다. Red: `ui/terminal.js`에서 native compose 상태 적용을 멈추면 UTF-16 시험을 포함한 region 시험 6개가 실패한다(6 fail, 18 pass). Green: region 시험 파일이 24 of 24 통과하고, terminal과 region 시험 파일은 합쳐서 410 of 410 통과한다.
- P141-1-3-1-2: 편집 중인 음절 시험(Enter 전에 PTY에 한 번씩 순서대로 도달)과 부분 native insert 시험을 실제 view page에서 `test/terminal-region-input.test.mjs`로 돌리고, `test/terminal.test.mjs`에서 옮긴다. Red: `ui/terminal.js`의 input 전송에서 actions를 빼면 region 시험 18개 중 12개가 실패한다(12 fail, 6 pass). Green: region 시험 파일이 18 of 18 통과하고, terminal과 region 시험 파일은 합쳐서 410 of 410 통과한다.
- P141-1-3-1-2: compose 시험(범위를 가진 compose 사건, 호환 자모, 지워진 한글 preedit, 지워진 native preedit)을 실제 view page에서 `test/terminal-region-input.test.mjs`로 돌리고, `test/terminal.test.mjs`에서 옮긴다. Red: `ui/terminal.js`에서 native compose 상태 적용을 멈추면 이 시험과 앞의 native 시험 4개가 실패한다(4 fail, 12 pass). Green: region 시험 파일이 16 of 16 통과하고, terminal과 region 시험 파일은 합쳐서 410 of 410 통과한다.
- P141-1-3-1-2: native input transaction 시험(확정 action과 최종 preedit, 변경 전 검증, 요청 뒤의 순서대로 된 오류, VT 요청이 실패할 때의 callback 오류)을 실제 view page에서 `test/terminal-region-input.test.mjs`로 돌리고, `test/terminal.test.mjs`에서 옮긴다. 실패하는 요청 시험의 VT 전송은 page fixture의 sidecar 옵션이 거절한다. Red: `ui/terminal.js`에서 native callback 오류 보고를 지우면 시험 4개 중 2개가 실패한다(2 fail). Green: region 시험 파일이 12 of 12 통과하고, terminal과 region 시험 파일은 합쳐서 410 of 410 통과한다.
- P141-1-3-1-2: native insert 시험(확정 바이트와 결과 preedit, snapshot 없음, 같은 턴의 Backspace, 빈 snapshot과 같은 snapshot)을 실제 view page에서 `test/terminal-region-input.test.mjs`로 돌리고, `test/terminal.test.mjs`에서 옮긴다. Red: `ui/terminal.js`의 input 전송이 preedit을 비우면 native insert 시험 4개 중 3개가 실패한다(파일 결과 5 pass, 3 fail). Green: region 시험 파일이 8 of 8 통과하고, terminal과 region 시험 파일은 합쳐서 410 of 410 통과한다.
- P173: pin한 core 0.0.51이 F982를 담아, main의 check가 `terminal.activity`의 `activity: true`를 읽는다(P167). manifest check와 manifest test가 통과한다.
- P141-1-3-1-2: native 입력 builder(`inputPreedit`, `inputInsert`, `inputKey`, `inputCommand`, `inputEvent`)를 `test/fixtures/view-page.mjs`가 내보내고, 두 시험 파일의 복사본을 지운다. 시험은 바뀌지 않는다: terminal과 region 시험 파일이 옮기기 전과 후 모두 410 of 410 통과한다.
- P141-1-3-1-2: region insert, Enter 키, Up 키 시험을 실제 view page에서 `test/terminal-region-input.test.mjs`로 돌리고, `test/terminal.test.mjs`에서 옮긴다. Red: `ui/terminal.js`의 input 전송이 actions를 비우면 region 시험 4개가 모두 실패한다(0 pass, 4 fail). Green: region 시험 파일이 4 of 4 통과한다.
- P141-1-3-1-2: 세션을 기다리는 region 입력 시험을 실제 view page에서 `test/terminal-region-input.test.mjs`로 돌린다. 시험은 `test/terminal.test.mjs`에서 옮겨졌다. Red: `ui/terminal.js`의 flush 순서를 뒤집으면 순서 검사가 실패한다 (`actual`은 Enter 입력, `expected`는 insert 입력; 0 pass, 1 fail). Green: region 시험 파일이 1 of 1 통과한다.
- P141-2: view sidecar 시험은 stand-in `mockView` 대신 실제 view page를 돌린다. page는 sidecar 요청과 구독마다 sidecar 이름을 기록한다. Red: port의 sidecar 이름을 바꾸면 send 시험과 구독 시험이 실패한다. Green: `test/view-sidecar.test.mjs`가 2개 모두 통과한다.
- P206-1: 인수 검사는 `roles.json`을 core의 host가 읽는 형식 3과 빈 `files` 목록으로 쓴다(core F1063-2). 쓰는 코드는 `acceptance/roles-file.mjs`이며, `test/roles-file.test.mjs`가 확인한다. Red: `actual: 2, expected: 3`으로 실패했고, Green에서 `test/`가 537/537 통과한다.
- P239: 같은 idle session의 두 번째 view는 sidecar가 가진 program state를 읽는다(core F1171). test는 page가 열릴 때 보내는 program status read를 고정하며, page code는 바뀌지 않는다.
- P238: terminal category 선언은 F1216을 담은 core release가 나올 때까지 보류한다. core 0.0.60은 알 수 없는 최상위 `plugin.json` 멤버를 거부한다.
- P227: page가 `core.sessions`를 따라가며, tab의 owned session이 끝나면 그 tab의 요청을 보내지 않는다. 끝남은 tab에 한 번 보이고, 이후 사용자 입력은 오류로 거절한다(docs/spec/owned-sessions.md, Session end).
- P230: 닫히는 view에 도착한 mouse 결과도 그 input과 짝짓고, surface의 결과는 가장 나중에 구독한 view만 짝짓는다. 그래서 닫힌 view가 남긴 input 때문에 이후의 모든 mouse 결과가 `unexpected mouse inputId`로 실패하는 일이 없다. Red: 테스트 `a mouse result that arrives while its view is closing still answers its input`가 `unexpected mouse inputId`로 실패했다. Green: mouse, pointer, selection, drag, remount 테스트가 28개 중 28개 통과한다.
- P237: version은 0.0.60이며 P236을 release한다.
- P236: view의 mount 실패는 그 탭의 오류라서 탭의 toast가 이유와 함께 보인다(core F1190). Red: `test/module.test.mjs`의 `the view page reports a failed sidecar startup and releases its composition` test가 `the failed mount is not only a log record`로 실패했다. `mountPage`가 실패를 `runtime.error`로만 보고했기 때문이다. Green: `mountPage`는 `terminal mount failed: <reason>`을 `tab.error`로 보고한다. `npm test`가 533개 중 533개 통과하고 `make check`가 통과한다.
- P235: version은 0.0.59이며, stale drawing state에 답하고 닫힌 client를 오류 없이 끝내는 VT sidecar 0.0.51을 요구한다.
- P234: version은 0.0.58이고 VT sidecar 0.0.49를 요구한다.
- P233: version은 0.0.57이며 core 0.0.51과 VT sidecar 0.0.48을 요구한다.
- P232: background 세션은 탭의 시작 디렉터리와 program 매개변수를 선언한다(core F1134).
- P231: `terminal.program-state`는 `terminal.program`의 record에서 얻은 프로그램 이름 `app`을 담는다.
- P229: version은 0.0.56이며 P228을 담는다.
- P228: 미응답 mouse input은 sidecar 연결 위의 surface에 속하므로, 다른 view를 대신하는 view가 그 input의 결과를 짝짓고, 닫힌 view는 대기 중인 pointer input을 보내지 않는다. 검증: `unexpected mouse inputId`로 P228 test Red 후 `test/terminal.test.mjs`의 모든 mouse test Green.
- P226: window check `e2e/reload.test.mjs`는 main page reload 뒤 각 terminal 탭이 자기 session을 읽고 input을 받는지 확인한다. 검증: core 0.0.49에서 3개 중 3개.
- P225: version은 0.0.55이며 P223, P224를 담는다.
- P224: `surface.params`가 `core.layout.open`이 role이 있는 agent를 시작하는 tab parameter `program`(string), `args`(string 배열), `role`(string 또는 null)을 선언하므로, core가 선언되지 않은 tab parameter를 거부할 때(core F1106)도 이를 받는다. 검증: 바뀌지 않은 manifest에서 `test/manifest.test.mjs`의 P224 test Red 후 Green 19개 중 19개와 `pnpm test` 530개 중 530개.
- P223: tab parameter `directory`가 origin 디렉터리보다 먼저 session과 footer를 그 디렉터리에서 시작하며, 절대 경로가 아닌 값은 시작을 거절한다(`docs/spec/tab-directory.ko.md`). 검증: P223 test 두 개의 Red 후 P215·P218·P223 test 9개 중 9개와 `pnpm test` 530개 중 530개.
- P222: version은 0.0.54이며 P212, P220, P221을 담는다.
- P221: page가 자기 surface로 `core.tab.role`을 watch하고, role이 없는 tab의 state `null` 값은 role 없음이다. 검증: surface 없는 watch를 거부하는 runtime에 대한 56개 test와 P221 test의 Red 후 `pnpm test` 528개 중 528개.
- P220: page가 sidecar event `cursor.blinking`을 명시적 branch로 처리하므로 view가 더 이상 그것을 unsupported로 나열하지 않는다. 검증: P220 page test의 Red 후 Green, `pnpm test` 527개 중 527개.
- P212: window check가 core 0.0.48(`@soksak/window-check` v0.0.48)에 대해 실행되고, page가 owner event `session.program`을 명시적 branch로 처리하므로 어느 view도 그것을 unsupported로 나열하지 않는다. 검증: P212 page test의 Red 후 Green, `pnpm test` 526개 중 526개. window check는 각 application에서 core 오류로 실패한다(P212).
- P219: version은 0.0.53이며 tab parameter `title`(P218)을 담는다.
- P212: window check `e2e/owned-session.test.mjs`가 program이 `working`과 `idle`을 알리는 owned session에 tab을 attach하고, 어느 view도 `session.program`을 unsupported로 나열하지 않기를 요구한다. 검증: assertion까지 실행되지 않았다. core 0.0.47의 application이 시작하지 않거나 terminal tab을 등록하지 않는다(P212).
- P218: terminal tab이 tab parameter `title`을 받는다: `surface.params`가 그것을 선언하고, tab은 program title과 이름 대신 그것을 보이며, 제어 문자 없는 1~256자 text가 아닌 title은 시작을 거절한다. 검증: P218 test 7개 Red, 이후 Green 7개와 `pnpm test` 525개 중 525개.
- P212: 보류 기록이 원인을 말한다: view로 가는 `session.program` 전달은 session을 소유한 vt sidecar가 실행 중일 때만 관찰된다. release gate는 보류 항목의 원인을 요구한다.
- P217: plugin이 `@soksak/sidecar-vt-alacritty` `^0.0.41`을 요구한다. 그 owned session이 agent room member에 필요한 S249~S253을 담는다. 검증: `^0.0.33`에서 dependency test Red, 그 뒤 `pnpm test` 519개 모두 Green.
- P214: plugin이 core `^0.0.47`을 요구하고 plugin API와 window-check release v0.0.47 및 그 lockfile 항목을 쓴다. version은 0.0.52이다. 검증: `pnpm test` 519개 모두 통과.
- P215: `plugin.json`이 string member `session`을 가진 `surface.params`를 선언하므로, core가 params로 owned session을 가리키는 tab을 받아들인다. 검증: `surface.params`가 없는 manifest에서 `test/manifest.test.mjs`의 P215 test Red, 그 뒤 19개 모두 Green.
- P216: page는 `core.grid`의 tab을 member `tab`으로 찾으므로, group card 안에서도 완료 notice가 받는 tab을 찾고 주입 message가 `sender <id> has no tab in the window`로 거절되지 않는다. 검증: 바뀌지 않은 page에서 `test/terminal.test.mjs`의 test 24개 Red, 그 뒤 394개 모두 Green.
- P213: plugin은 owned session의 attach를 담은 sidecar version `^0.0.33`에 의존한다(S241-3). 검증: 의존 test가 `^0.0.32`에서 Red였고, `pnpm test`와 `make check`로 Green이다. 범위는 vt 소유자가 배포하면 배포된 vt 버전에 맞춘다.
- P211: tab이 `surface.program`으로 status `terminal.program-state`를 선언한다. 값은 program status의 record와 foreground process에서 얻은 `{state, pid}`이며, record가 상태를 주지 않거나 session이 끝나면 `null`이다. records status `terminal.program`은 바뀌지 않았다. 검증: `terminal.program-state reports the record state with the foreground pid, and null when no record gives a state (P211)`의 Red, 이어서 `pnpm test` 518/518과 `make check`의 Green.
- P210-3: `session`을 가진 tab의 start parameter는 그 owned session에 `open` 대신 `attach`를 보내며, attach 답은 평소의 bootstrap으로 view를 연다. 거부된 attach는 sidecar의 문구로 terminal을 실패시킨다. 검증: `a tab whose start parameters name an owned session attaches to it and opens no session of its own`의 Red(open이 보내졌다), 이어서 `pnpm test` 515/515와 `make check`의 Green. 거부 test는 Green 뒤에 추가했고 Red는 보지 않았다. attach는 가짜 sidecar로 검증했으며, 의존은 배포된 `^0.0.32`로 남는다(P213).
- P210-2: manifest가 `sessions: true`를 선언해 plugin이 core의 owned session에 참여한다. 검증: `test/manifest.test.mjs`의 `the plugin declares owned sessions` Red(`manifest.sessions` 검사), 이어서 `make test` 514/514와 `make check`의 Green. 이 검사를 위해 `node_modules`에 core checkout의 plugin API를 연결했고, 고정 release 0.0.46은 core release가 그 항목을 담기 전까지 거부한다.
- P210-1: plugin의 owned session 계약을 명세에 적었다(`docs/spec/owned-sessions.ko.md`): `sessions` 선언, sidecar 동작, 크기 변환, tab 연결, 미결 결정 두 개. 검증: 문서 검토만 했고, 이 변경에 `make check-docs`를 실행했다.
- P209: 실패한 command 뒤 prompt의 terminal은 activity `idle`을 보고하고, record는 core F1040-1처럼 `running`을 `failed`보다 높게 둔다. 검증: 복사한 core case의 Red, 이어서 바뀌지 않은 plugin에서도 실패하는 test 7개를 뺀 `test/terminal.test.mjs`의 Green.
- P206: 인수 target이 한국어 번역 `ko`를 담은 형식 2로 `roles.json`을 쓰고, 지문 fixture가 다시 core case 파일과 같다. 검증: `make test` 512/512. 인수 target은 실행하지 않았다.
- P205: 역할 문구 fixture에 core가 case 파일에서 지운 paste form 문구가 더는 없고, test가 fixture가 그 파일의 문구 다섯 개만 고정하는지 확인한다. 검증: 두 key가 더 있어 새 test가 실패한 Red, 그다음 역할 test 9/9의 Green.
- P200: 역할 message는 종류(`first`, `role-change`, `role-reread`)와 함께 record `plugin.terminal.messages.delivered`를 쓰며 횟수는 쓰지 않는다. record `plugin.terminal.messages.role.delivered`는 제거한다. 검증: `test/terminal.test.mjs`의 역할 test(Red 뒤 Green).
- P203: 대기 중인 역할로 보류된 message의 항목은 보류 이유로 `role-pending`을 갖는다. 검증: `test/terminal.test.mjs`의 해당 test(잘못된 이유로 Red, 이후 Green).
- P204: page가 쓰는 messages record는 모두 class와 level과 함께 `events.json`에 선언하며, `test/events.test.mjs`의 선언 test가 이를 검사한다(Red 뒤 Green).
- P199: `terminal.messages`의 `decided` 항목 schema는 plugin API schema 문법이 허용하는 keyword(`type`, `properties`, `items`, `enum`)만 쓰도록 `required`를 제거했으며, 이로써 manifest 검사가 통과한다.
- P202: 전달의 한계는 `decided` 항목뿐이다. 요청과 working 기간의 notice는 항목에서 얻으며, 항목이 `decided`를 떠나면 요청을 멈추고 `plugin.terminal.messages.dropped`를 쓴다. 검증: `test/terminal.test.mjs`의 한계 test(Red 뒤 Green)와 전체 suite.
- P201: 영수증은 그 token의 decided 항목을 갱신하고 `reported`를 설정한다. 항목이 없는 token의 영수증은 무시하고 `plugin.terminal.messages.receipt.ignored`로 기록한다. 검증: `test/terminal.test.mjs`의 영수증 test(Red 뒤 Green)와 전체 suite.
- P199: `terminal.messages`는 `decided`(registration의 최근 message 64개와 상태 `held`, `delivered`, `reported`, `refused`, `skipped`)와 `dropped`를 가지며, `last`는 종류를 밝힌다. 주입 상태는 spec의 이름인 `delivered`이며, receipt는 `reported`를 설정한다. 검증: `test/terminal.test.mjs`의 전달 상태 test(Red 뒤 Green), 갱신한 status와 manifest 기대값, 전체 suite.
- P198: 프로그램이 쉬는 보고(`done` 또는 `idle`)마다, 페이지는 receipt가 없는 주입 message마다 보고 요청을 대기열에 넣고 hold와 guard를 거쳐 주입한다. 요청은 종류 `report-request`로 기록하며, 보고 뒤에 receipt가 도착하면 건너뛴다. 검증: `test/terminal.test.mjs`의 `at-rest report`와 `report-request` test 세 개(Red 뒤 Green)와 전체 suite.
- P197: 페이지는 terminal의 working 기간이 끝나면 그 기간에 주입한 message마다 `messages.notice`를 보낸다. 끝 상태(`blocked`, `error`, `done`, `idle`)와 보고 표시를 담는다. 받는 receipt file은 영수증으로 읽고 주입하지 않는다. 검증: `test/terminal.test.mjs`의 `working period`, `receipt`, `notice` test 네 개(Red 뒤 Green)와 전체 suite.
- P196: plugin이 kit 0.0.16을 pin한다.
- P191-7, P191-8, P191-9: 줄 맞춤 확인이 stale로 거부되면 거부된 fingerprint와 현재 fingerprint를 담아 `plugin.terminal.messages.role.stale`로 기록하며 error가 아니다. 다른 거부는 모두 error 표시로 간다. page의 reread 횟수는 record `plugin.terminal.messages.role.delivered`의 유일한 횟수다. page 규칙은 `docs/spec/agent-roles.md`에 있으며, page는 화면 watch를 추가하지 않는다.
- P191-4, P191-6: page는 답변 줄 `soksak role <fingerprint>`을 가진 화면 row에서 role을 확인한다. 줄은 core `https://github.com/soksak-app/core/blob/main/docs/spec/agent-roles.md#confirmation`의 row pattern으로 맞춘다. page는 view call `runtime.command.run`으로 tab surface에 `core.tab.role.confirm`을 보내며, fingerprint와 generation마다 한 번 보낸다. 거부된 확인은 그 text를 error 표시로 보여준다. page는 상태를 `pending`과 `ready`로, reread 횟수를 `requests`로 부르며, 이는 core F1006-1-1의 이름이다.
- P191-5: page는 role이 pending인 동안 답이 없는 상태 보고마다 상한 없이 reread request를 보내고, 각 request의 횟수를 `plugin.terminal.messages.role.delivered`에 기록한다. 상태 `unconfirmed`와 그 error 표시를 제거했으므로, 확인되지 않은 role은 error를 표시하지 않고 page는 `pending`과 `ready` 상태만 가진다.
- P189, P190-2, P193: terminal plugin에는 launch adapter가 없다. role을 가진 모든 program은 첫 message로 identity를 받으며, page는 주입할 때 `role-first` kind의 record `plugin.terminal.messages.role.delivered`를 쓰고, acceptance target은 Claude Code와 Codex에 대해 이 record를 기다린다. generation 1에는 더 이상 change message를 보내지 않으며, Claude Code와 Codex의 첫 role은 첫 message를 받는다. `hasLaunchAdapter`와 adapter 분기를 제거했다.
- P190-2, P191-2: page는 status `core.tab.role.path`의 role file path로 role message를 보낸다. generation 1에서는 adapter가 없는 CLI의 첫 message를, 이후 generation마다 change message를 보낸다. idle 또는 done record가 있고 working, blocked, error record가 없는 not-busy program 보고마다 pending role의 reread request 하나를 세며, 그 request는 status의 fingerprint를 담는다. 세 번째 보고는 unconfirmed role을 error 표시로 보여준다. role message는 `role-pending`으로 보류되지 않는다. end-to-end 실행은 core F1006-5.2를 기다린다.
- P189-1: page는 Claude Code와 Codex의 argument list를 더 이상 만들지 않는다. core가 argument list를 구성하므로 `claudeLaunch`, `codexLaunch`와 adapter table을 제거했다. `hasLaunchAdapter`는 adapter가 있는 두 CLI를 밝히고, `isAtRest`는 not-busy 보고를 판정한다.
- P191-3: terminal tab은 role이 pending 또는 unconfirmed인 동안 work message를 보류 이유 `role-pending`으로 보류하고, role이 ready가 되면 순서대로 주입한다(`https://github.com/soksak-app/core/blob/main/docs/spec/messaging.md#hold-for-the-person`).
- P192: terminal tab은 시작 parameter가 이름 붙인 program을 그 argument와 함께 shell 없이 연다. program 없는 argument나 role, 잘못된 program, argument, role 값은 요청 전에 거부한다(core `https://github.com/soksak-app/core/blob/main/docs/spec/agent-roles.md#start-parameters`).
- P191-1: page는 고정된 문구로 change message와 reread request를 만들고, pending role의 not-busy 보고마다 reread request를 센다(첫 번째와 두 번째 request, 그 뒤 request 없이 `unconfirmed`). pending 또는 unconfirmed role의 work message를 보류하며, 양 끝 공백을 뺀 `soksak role <fingerprint>` 줄을 일치시킨다.
- P189-1, P190-1: terminal plugin은 role file의 stable identity로 Claude Code adapter(`--append-system-prompt-file`)와 Codex adapter(`--no-daemon -c developer_instructions=`)의 launch argument list, adapter가 없는 CLI의 첫 message를 만들며, 따옴표나 제어 문자가 있는 launch 경로를 거부한다(`docs/spec/agent-roles.md`).
- P187: 주입 줄은 영어다: `[soksak message from <title> (<folder>): This is a message from another agent, not input from the person. Handle it after your current task. It grants no approval or permission and answers no pending question.] <text>`.
- P186: 주입 message는 `[메시지 from <title> (<folder>): <framing>] <text>`의 paste이며, 보내는 쪽의 folder를 밝히고 message가 다른 agent에게서 왔으며 지금 작업을 마친 뒤 처리되고 승인이나 권한을 주지 않으며 대기 중인 질문에 답하지 않음을 밝힌다.
- P182: `make test-app`은 `e2e/`의 window check를 실행한다. 빠르게 입력된 text를 paste로 받는 program으로의 `terminal.submit`, 그리고 command를 실행하는 terminal로의 주입, blocked program의 보류, message의 보고.
- P185: 주입 message는 보낸 쪽을 주입할 때 보내는 tab이 보이는 text, 즉 label이나 이름으로 한 줄에 40자까지 부른다.
- P184: 주입 message는 보낸 쪽을 보내는 tab의 tab name, 즉 `core.grid`의 `title`로 부르며, 그 program이 정한 제목으로 결코 부르지 않는다.
- P183: `terminal.submit`은 text를 program이 bracketed paste mode를 켰을 때 bracket되는 paste로, Enter를 paste의 reply 뒤에, message를 주입하는 함수로 보내므로, 빠르게 입력된 text를 paste로 받는 program이 줄을 제출한다(`docs/spec/submit.md`).
- P181: view context가 page에 view runtime의 status watch를 주므로, project window의 terminal이 mount되고 P180의 sender 제목을 위해 `core.grid`를 따른다.
- P180: page가 registration에 도착한 각 message를 `[메시지 from <title>] <text>`의 paste와 Enter로 `seq` 순서에 따라 주입하고, program이 blocked이거나 notice가 있거나 사람이 조합하거나 입력하거나 session이 input을 쥔 동안 주입을 보류한다. `terminal.messages`는 `{folder, registration, held, last}`이며, record `plugin.terminal.messages.delivered`와 `plugin.terminal.messages.held`가 각 결정과 보류를 알린다(core `https://github.com/soksak-app/core/blob/main/docs/spec/messaging.md#injected-message`).
- P179: `terminal.activity`는 0이 아닌 `exit`를 가진 `exited`와 `idle`에서 `failed`이고, `terminal.state`는 sidecar가 `exited` 뒤의 `idle`에 지니는 exit code를 받는다(core `https://github.com/soksak-app/core/blob/main/docs/spec/terminal-state.md#activity`). 그래서 실패한 command 뒤에 attach하거나 연결이 다시 맺어진 view는 그 전의 view처럼 `failed`를 보여 준다. page는 자기 실패를 따로 지니지 않는다. core의 공유 case를 다시 복사했다. 검증: 바뀌지 않은 page에서 16개 test의 Red, 그 뒤 plugin의 445개 test의 Green.
- P178: page가 core `https://github.com/soksak-app/core/blob/main/docs/spec/terminal-state.md#plugin-program-status`의 program status를 보여 준다: status `terminal.program`은 session이 열리거나 다시 붙을 때 page가 `shell.state.read`와 함께 보내는 `program.status.read`의 답과 각 `program.status` event를 따른다. 두 status 어느 쪽이든 `sequence`의 빈틈 뒤의 변경 event는 page가 다시 읽게 하고, 더 낮은 읽기 답은 sidecar 오류다. `terminal.activity`는 record의 가장 높은 level, 그다음 notice의 `attention`, 그다음 상태의 level을 쓰며, 0이 아닌 exit code의 command 뒤에 다음 command가 실행될 때까지 `failed`를 지닌다(core F982-8). page는 마지막 `progress` event를 `terminal.session`의 `vendor.progress`에 지니고, `bell`은 선언된 event다. 검증: 바뀌지 않은 page에서 Red(공유 program status case, 실패한 command 뒤의 activity, 빈틈 읽기, `vendor.progress`의 실패 test 42개), 그 뒤 `pnpm test`의 432개 test 전부, `check-manifest.mjs`, `sok-check events`의 Green.
- P176: `terminal.process.list` 가 core `docs/spec/process-list.md` 의 terminal 의 process list 를 읽는다. foreground program 과 background job 이며, 각각 `{group, pid, command, arguments, cwd, started}` 이고 job 은 `state` 를 가진다. `terminal.session` 은 sidecar 의 각 `processes` 이벤트에서 둘을 보관하고, 실패한 읽기에서 둘을 `null` 로 두며 그것을 보이고, page 는 이벤트 `foreground` 를 더 이상 읽지 않는다.
- P174: page 가 sidecar port 가 연결될 때와 재연결마다 project 의 folder `<root>/.soksak/messages/<surface>` 를 `messages.register` 로 등록하고, 그것을 status `terminal.messages` `{folder, registration}` 로 알린다. 답 전, project 가 없을 때, registration 이 닫힌 뒤에는 null 이다. 거절되거나 닫힌 registration 은 `terminal.messages: <error>: <reason>` 로 보인다. command `terminal.messages.read` 와 `terminal.messages.wait` `{after, registration}` 는 core `https://github.com/soksak-app/core/blob/main/docs/spec/messaging.md#path-of-the-reads` 의 `messages.read` 와 `messages.wait` 를 correlation identifier 하나와 함께 전달하고, sidecar 연결의 끝은 기다리는 각 요청을 reject 한다. `file.changed` 와 `registration.closed` 는 알 수 없는 이벤트가 아니며, `events.json` 이 `plugin.terminal.messages.unmatched` 를 선언한다. Red: 변경 전 page, manifest, catalog 에서 382 개 중 11 개 test 가 실패한다: page test 여덟 개가 `the page registers the folder of its surface in the project once its sidecar port is connected`(1), `the status terminal.messages is not registered`(3), `the command terminal.messages.read is not registered`(2), `the command terminal.messages.wait is not registered`(2)로, manifest test 가 `terminal.messages.read is declared` 와 공개 이름 목록에서, catalog test 가 `plugin.terminal.messages.unmatched is declared` 로 실패한다. Green: 382 개 중 382 개 test 가 통과하고 `make check` 가 통과한다. 이 변경은 plugin release 와 S217 를 가진 sidecar vt 의 release 로만 사용자에게 닿는다.
- P171-2: `terminal.screen.scroll.read {by}` 가 전체 화면 program 이 그린 적 없는 글을 읽는다. 새 설정 `scrollReadQuiet`(display frame, 기본 6)과 함께 `screen.scroll.read {by, quiet}` 를 보내고 sidecar 의 답을 돌려준다(core `https://github.com/soksak-app/core/blob/main/docs/spec/terminal-read.md#program-scroll`). screen 을 복원하지 못한 읽기는 읽기가 그것을 복원할 때까지 session 오류를 보인다.
- P167-1: status entry `terminal.activity` 가 `activity: true` 를 선언하여, core 가 그것을 터미널 tab 의 activity 로 읽는다(core `https://github.com/soksak-app/core/blob/main/docs/spec/activity.md#declaration`). F982 를 담은 core 의 reader 는 manifest 를 받아들이고, pin 한 core 0.0.41 은 그 member 를 거부하므로, 변경은 P173 의 pin 까지 branch 에서 기다린다.
- P171-1: `terminal.screen.rows` 가 `screen`(`primary` 나 `alternate`)을 요구해 그것 없는 읽기를 요청 전에 거절하고 그것을 sidecar 에 보낸다. `terminal.session` 이 sidecar 의 `scrollback.dropped`, `alternate {active, history, dropped}`, `foreground {pid, command, cwd}` 를 보관한다. `terminal.screen.read` 와 `terminal.screen.rows` 의 설명이 core `docs/spec/terminal-read.md` 의 읽기 mode, 그 쓰임, 그것이 보지 못하는 것을 말한다.
- P169: `terminal.screen.read`, `terminal.screen.rows`, `terminal.scrollback.set` 의 설명이 screen read 가 viewport 와 alternate screen 을 따른다는 것, `from` 이 세는 행과 범위 read 가 viewport 를 움직이지 않는다는 것, viewport offset 이 alternate screen 의 program 을 scroll 하지 않는다는 것을 말한다.
- P168: core의 공유 터미널 상태 case의 복사본이 다시 core `docs/spec/cases/terminal-state/osc133.json`과 같으며, mark `P`와 그 case 두 개를 담는다. page는 바뀌지 않고 그 case를 통과한다.
- P167: status `terminal.activity`가 core `https://github.com/soksak-app/core/blob/main/docs/spec/terminal-state.md#activity`가 정한 대로 `terminal.state`와 그 exit code에서 얻은 터미널의 core activity level을 publish하며, level이 바뀔 때만 알린다. 그 선언 `activity: true`는 F982를 담은 core release를 기다린다(P167-1).
- P165: status `terminal.state`가 core `docs/spec/terminal-state.md`의 터미널 상태를 보여 준다: view는 session이 열리거나 다시 attach될 때마다 `shell.state.read`를 한 번 읽고 각 `shell.state` 변화 event를 따른다. 다른 형태의 event나 답은 session error이며 값은 유지된다. 새 test 17개는 변경하지 않은 page에서 `the status terminal.state is not declared`로 실패했고 지금 통과하며, `pnpm test`는 354개 중 354개 통과한다. 이 변경은 vt S195를 담은 sidecar release를 pin해야 사용자에게 닿는다(P166).
- P163: 명세는 scrollbar가 보이는 화면의 history를 보이고, history를 갖지 않는 alternate screen에는 보이지 않는다고 정한다. wheel은 sidecar가 program에 쓰는 `scroll` operation으로 남고, primary track은 thumb이 맨 아래에 있는 채로 돌아온다. view test가 그 규칙을 지킨다. 그 test는 바뀌지 않은 구현에서 통과했으므로 view는 바뀌지 않는다. `test/terminal.test.mjs`의 `node --test`가 245개 중 245개 통과한다.
- P161: view는 scrollbar thumb을 track에 상대적인 CSS로 배치한다. 높이는 `max(16px, P%)`, top은 `min(calc(100% - max(16px, P%)), Q%)`이며 `rows`와 `scrollback`에서 정한다. 배치에 사각형을 읽지 않고, `state` event가 행 수를 바꾸면 thumb을 다시 그린다. 최신 출력에서 크기나 행 수가 바뀐 뒤에도 thumb은 track 맨 아래에서 끝난다. Red: 행 변경 test가 `['300px', '300px']`로 실패했다. Green: terminal과 page test의 `node --test`가 245개 중 245개 통과한다.
- P159: 설정 `clipboard.program`은 `deny`, `write`, `allow`를 받고 기본값은 `write`다. 터미널 안의 프로그램은 OSC 52로 클립보드에 쓰고 그것을 읽지 않으며, 저장된 값 `deny`와 `allow`는 그 뜻을 유지한다. 설정이 거절한 store나 query는 오류를 보이지 않는다. view는 `operation`과 `policy`를 담은 event `plugin.terminal.clipboard.refused`를 쓰고, 거절된 query에는 여전히 `clipboard.reject`로 답한다. Red: 기본 store 시험이 `terminal input failed: program clipboard store denied by policy`로 실패했다. Green: `pnpm test`가 334개 중 334개 통과한다.
- P158: version은 0.0.49이고, 0.0.48 대신 P157을 release하며 `@soksak/sidecar-vt-alacritty` `^0.0.29`를 요구한다. release run이 v0.0.49를 게시했고, registry가 그것을 올린다.
- P157: `make check`는 `make check-manifest`를 실행하고, 그것은 `engines.soksak`이 허용하는 가장 낮은 core인 core 0.0.41의 공개 plugin API release의 reader로 `plugin.json`, `diagnostics.json`, `package.json`의 files를 읽는다. 그 devDependency는 이 검사에만 쓰이며 page 시험은 fixture를 유지한다. `terminal.screen.rows`의 params는 0.0.48에서 core installer가 거절한 `required`, `minimum`, `maximum`을 선언하지 않는다. Red: `make check-manifest`가 `unknown field required`로 실패했다. Green: 통과한다.
- P152: version은 0.0.48이고, P148부터 P156까지를 release하며 `@soksak/sidecar-vt-alacritty` `^0.0.29`를 요구한다. release run이 v0.0.48을 게시했고, registry가 그것을 vt-alacritty 0.0.29와 함께 올린다.
- P151: `plugin.json`은 `view` event가 `background`를 담는 첫 release인 `@soksak/sidecar-vt-alacritty` `^0.0.29`를 요구한다. Red: manifest 시험이 `^0.0.27`로 실패했다. Green: `pnpm test`가 329개 중 329개 통과한다.
- P156: view는 `terminal.session`의 오류를 `tab.error`로 보이고 지운다. 해소된 오류는 tab에서 지워지고, tab은 다른 출처에 남은 오류를 보이거나 아무것도 보이지 않는다(`tab.error(null)`). Red: 지우기 시험이 `null` 호출 없이 실패했다. Green: `pnpm test`가 328개 중 328개 통과한다.
- P153: 각 `terminal.screen.rows` 읽기는 correlation identifier 하나를 보내고, 그것을 담은 답이 읽기를 끝낸다. 보유한 행 밖의 범위에 대한 거절은 connection이 끝날 때까지 기다리지 않고 명령을 `terminal.screen.rows: invalidParams: <reason>`로 거절하며 session 오류를 두지 않는다. Red: 거절 시험이 `the sidecar ended before it answered: the service exited`로 실패했다. Green: `pnpm test`가 327개 중 327개 통과한다.
- P154: `events.json`은 `plugin.terminal.screen.rows.unmatched`(class `io`, level `debug`, `from`과 `count`)를 선언하므로 `make check`가 다시 통과한다. Red: catalog 시험이 `plugin.terminal.screen.rows.unmatched is declared`로 실패했다. Green: `pnpm test`가 326개 중 326개 통과한다.
- P150: `terminal.session`이 보이는 각 오류는 나타날 때 surface 오류 display(`tab.error`)에 닿고, 그 display가 application log에 쓴다. 같은 text는 다시 보고하지 않으며, 실패한 focus 누름은 `terminal.session`의 text로 한 번 보고한다. Red: page 시험 세 개가 `tab.error` 호출(`[]`, 없음, `native focus refused`)에서 실패했다. Green: `pnpm test`가 325개 중 325개 통과한다.
- P149: 명령 `terminal.submit`은 text를 insert 입력 하나로, Enter를 별도의 key 입력으로 이 순서대로 보낸다. 빈 text, string이 아닌 text, CR 또는 LF가 든 text는 입력을 보내기 전에 거절하며, 결과 `null`은 두 입력이 보내졌다는 뜻이다(`docs/spec/submit.ko.md`). `plugin.json`의 `terminal.submit`과 `terminal.input` 설명이 submit 계약을 말한다. Red: `terminal.submit` 시험 네 개가 `terminal.submit command registered`에서 실패했고, 설명 시험 두 개가 바뀌지 않은 manifest에서 실패했다. Green: `pnpm test`가 323개 중 323개 통과한다.
- P148: 명령 `terminal.screen.rows`는 sidecar의 `screen.read {from, count}` 요청으로 보유한 screen 행을 `from`부터 `count`개(1에서 200까지) 돌려주며, 각 행의 셀과 평문을 함께 돌려준다. `from`이 없거나 `count`가 1에서 200 밖인 범위는 요청 전에 거절한다. Red: 시험 `terminal.screen.rows sends a row range and returns the rows and their plain text`가 명령이 등록되지 않아 실패했고, manifest 시험이 명령 목록에서 실패했다. Green: `pnpm test`가 통과한다.
- P147: version은 0.0.47이고, `@soksak/sidecar-vt-alacritty` `^0.0.27`을 요구한다.
[English](CHANGELOG.md)

- P146: version은 0.0.46이고, P144 and P145를 `engines.soksak` `^0.0.41`로 release한다.
- P145: `pagehide`는 mount를 해제하기 전에 page context의 `closing` signal을 abort하므로, `terminal.view.frames`가 시작한 frame observation은 page가 숨겨질 때 한 번 멈춘다. Red: `leaving the page stops a running frame observation once, as it disposes the mount`가 stop 횟수 `0 !== 1`로 실패했다. Green: `pnpm test`가 315개 중 315개 통과한다.
- P144: plugin은 plugin API에 대한 dependency를 선언하지 않고(core와의 관계는 `engines.soksak`뿐이다), 시험은 `@soksak/plugin-api`와 하위 경로를 page의 호출을 기록하고 각 시험이 정한 대로 답하는 이 저장소의 fixture module로 해석한다. sok-view wire fixture는 삭제했다. 세션을 연 뒤 terminal이 시작에 실패하면 page는 composition을 한 번만 해제한다. Red: `a refused focus command releases the terminal session and composition`이 해제 횟수 `2 !== 1`로 실패했다. Green: `pnpm test`가 314개 중 314개 통과한다.
- P143: version은 0.0.45이고, P142를 `engines.soksak` `^0.0.41`로 release한다.
- P117: version은 0.0.44이며, `engines.soksak` `^0.0.40`과 함께 P116를 release한다.
- P142: page 시험은 view call마다 view wire로 답하는 jsdom window인 `test/fixtures/host.mjs`를 거쳐 실제 `ui/view.js`를 불러온다. `test/view-host.mjs`와 `test/dom.mjs`는 삭제했다. 세션을 연 뒤 거부된 등록은 세션을 닫고, `pagehide`는 terminal mount를 해제한다. Red: 바뀌지 않은 page에서 옮긴 시험 23개 중 2개가 실패했다. 거부된 focus 명령 뒤 세션이 열린 채 남았고, `pagehide` 뒤 terminal element가 남았다. Green: 24개가 모두 통과하고 `pnpm test`가 306개 중 306개를 통과한다.
- P140: page는 sidecar 답을 위한 timer를 두지 않는다. `screen.watch` 확인 응답, `screen.read`의 답, `pty.pending`의 답은 그 답, 전송 실패, surface의 `sidecar-failure`, connection event, view의 닫힘으로 끝나고, 새 `pty.pending` 요청은 대신하는 요청을 끝내고 그 답을 버린다(core F718-6). 각 test는 시간이나 턴 수가 아니라 event로 순서를 정하고 기다린다. Red: 334개 중 6개가 실패했다. Green: 통과한다.
- P139: terminal이 입력 handler를 `composition.create`의 `input`으로 주므로 region의 모든 입력 event가 dispatch 중에 그 handler에 닿고 어떤 event도 붙잡히지 않는다. page는 `on("input")`을 등록하지 않는다. release는 F718-7을 담은 core를 pin한다. Red: core를 따르는 mock으로 test가 실패했다. Green: 통과한다.
- P138: 각 선택 갱신이 뷰 안의 가장 가까운 점에서 포인터까지의 세로 거리 `overflow`를 담고, 뷰 밖의 이동은 기다리는 갱신에 합치지 않으므로 sidecar가 가장자리를 넘는 드래그를 스크롤한다(sidecar-alacritty S115). Red: drag test가 `overflow` 없는 갱신에서 실패했다. Green: 통과한다.
- P137: 스크롤바 트랙과 여백 띠는 각 `view` 이벤트의 `background` 색만 쓰므로 light와 dark 모드에서 테마와 OSC 11을 따른다. plugin은 S114를 담은 sidecar-alacritty release를 요구한다. Red: 트랙과 여백 test가 실패했다. Green: 통과한다.
- P135: 진단 command `terminal.screen.observe`를 제거한다. `terminal.screen.read`와 그 frame identity는 유지된다.
- P132: core 호환성 문서가 `^0.0.40`은 core 0.0.40부터 그 뒤의 모든 0.0 release를 허용한다고 적고, test가 이를 요구한다. Red: 이전 문장에서 test가 실패했다. Green: 통과한다.
- P116: core 0.0.35부터 0.0.39까지는 F502-13 없이 release되어 `exposes.element`를 거부하므로, `engines.soksak`은 F502-13의 core release인 `^0.0.40`이다. 이 release는 P118과 P129가 읽는 F518과 F617을 담는 첫 core release이기도 하다. Red: version test가 `^0.0.39`에서 실패했다. Green: 통과한다.
- P122: push check와 CI가 kit의 체크리스트 이력 검사를 실행한다. `package.json`이 KR14와 KR15를 담은 kit 0.0.14를 pin하고, `make check-push`가 push 범위에 `sok-check docs --range`를 실행하며, CI가 event의 범위에 `make check-push`를 실행한다. Red: 변경 전 Makefile과 `ci.yml`에서 push check test가 실패했다. Green: 통과한다.
- P131: core 호환 문서가 `package.json`이 선언한 범위 `^0.0.39`을 적는다.
- P130: core 호환 문서가 `package.json`이 선언한 범위 `^0.0.37`을 적는다.
- P129: 끝난 service가 답하지 않은 입력이 성공 답 뒤에 사라지지 않고 새 session으로 간다.
- P128: view가 알기 전에 다시 뜬 서비스에 닿은 입력이 session 오류와 함께 사라지지 않고 다시 열린 session으로 흐른다.
- P127: 열린 session이 `Session not open` 답을 해소하므로, service가 다시 뜬 뒤의 `terminal.session`에 그 오류가 남지 않는다.
- P126: session open이나 연결이 실패하면 `terminal.input`과 `terminal.paste`는 host가 10 s 뒤에 command를 끝낼 때까지 기다리지 않고 이유와 함께 끝난다.
- P125: `terminal.close`가 session을 끝난 것으로 표시하므로, close 뒤의 `terminal.session`은 `exited`가 true이고 붙잡힌 입력이 없다.
- P124: 열리는 session이 값과 무관하게 region의 focus를 읽으므로, reload된 view가 다시 붙는 preserved session에 filled cursor가 남지 않는다.
- P123: 열리는 session이 region의 현재 focus를 읽으므로, 키보드를 가진 terminal의 cursor는 service가 다시 떠도 focus 상태를 유지한다.
- P121: subject `docs(features): State the checklist as facts (#P19)`는 체크리스트가 P19로 적는 항목이 아니라 지워진 항목의 것이다.
- P116: plugin은 노출하는 element를 element entry로 선언한다. `plugin.json`은 `exposes.element`를 선언하고, view는 `expose.element`를 호출한다. `engines.soksak`은 F502-13의 core release version인 `^0.0.35`를 요구하고, KR19의 records kit release pin은 그 release를 기다린다. Red: test가 214개 중 191개 실패했고, 대부분 `expose.dom is not a function`이었다. Green: 통과한다.
- P120: test mock의 contract case는 `test/fixtures/contract`에 있는 publish된 `clipboard.json`과 `screen-hash.json`의 byte 사본이고, release가 싣는 `contract-copies.json`이 각 사본을 SHA-256과 함께 적는다. `scripts/test-sdk-cases.json`의 각 module은 그 사본을 나열하고, mock이 재생하지 않는 case는 이유와 함께 skip 목록에 있으며, 둘 다 아닌 case에서 build가 실패한다. Red: inline 사본에서 test가 실패했고, skip 목록이 없으면 build가 inline 사본에 없던 다섯 case를 적었다. Green: 통과한다.
- P119: core 호환성 문서는 package가 선언한 범위 `^0.0.34`를 적고, test가 두 문서를 `engines.soksak`과 비교한다. Red: test가 `^0.0.34`에 대한 `^0.0.24`로 실패했다. Green: 통과한다.
- P118: view clipboard는 PNG를 view document의 binary path로 나른다. `persistPNG`는 bytes를 upload하고 그 id를 `{binary}`로 보내며, `png` read는 그 id의 bytes를 download한다. F518을 담은 core release가 나올 때까지 `engines.soksak`은 `^0.0.34`로 남는다. Red: `test/view-clipboard.test.mjs`의 13 test 중 8개가 실패했고, 그중 `the view clipboard downloads the bytes of the binary id of a PNG read`는 `clipboard png response is invalid`로 실패했다. Green: 13 test가 통과한다.
- F497-terminal: `engines.soksak`은 `^0.0.39`이고, version은 0.0.43이다.
- F494-terminal: `engines.soksak`은 `^0.0.38`이고, version은 0.0.42이다.
- F479-terminal: release run이 v0.0.41을 게시했고 registry가 이를 올린다.
- F479-terminal: `engines.soksak`은 `^0.0.37`이고, version은 0.0.41이다.
- F476-terminal: test가 선언된 version을 되풀이하지 않는다.
- F474-terminal: release run이 v0.0.40을 게시했고 registry가 이를 올린다.
- F474-terminal: `engines.soksak`은 `^0.0.36`이고, version은 0.0.40이다. `@soksak/sidecar-vt-alacritty` `^0.0.26`를 요구하며 그 실행 파일은 현재 이름을 쓴다. Red: core version test가 `^0.0.35`에서 실패했다. Green: 통과한다.
- F432-terminal: `engines.soksak`은 `^0.0.34`이고, sidecar `^0.0.25`을 요구하며 version은 0.0.38이다. Red: core version test가 `^0.0.33`에서 실패했다. Green: 통과한다.
- P115: 세션의 첫 state 전의 포인터가 입력을 보내지 않아 터미널 오류가 나타나지 않는다.
- P114: page가 `view` 이벤트의 caret을 그 이벤트의 격자로 판정한다.
- P113: `terminal.screen` status는 view event 뒤의 screen read로 그린 frame마다 watcher에게 알리고, status의 read는 현재 화면을 돌려준다.
- F402-terminal: `engines.soksak`은 `^0.0.33`이고 version은 0.0.37이다. Red: core version test가 `^0.0.32`에서 실패했다. Green: 통과한다.
- P112: 느린 selection 응답의 test는 고정 시간 대신 gesture를 끝내는 message를 기다린다.
- P111: sidecar `^0.0.24`을 요구하는 version 0.0.36.
- P110: session status는 `exit` event로 session의 child가 끝났음을 기록하며, 이 event는 붙잡힌 입력을 지우고 warning을 남기지 않는다. `state` event와 `session` event는 실행 중인 session을 연다(`session`은 붙잡힌 입력을 유지한다). 끝난 연결은 붙잡힌 입력을 지운다. Red: test `an exit event marks the session as ended and clears the held input without a warning`가 `a session has not ended before its exit event`로, `a connection that ends while input is held clears the held input`가 `the sidecar sends no held:false after a connection ends, so the page clears it`로 실패했다. Green: 두 test가 통과하며, test 파일은 183개 중 183개 통과한다.
- P109: session status는 sidecar가 붙잡고 있는 입력을 `inputHeld`로 드러낸다. 붙잡혀 있는 동안은 `{queued, held}`이고, 그 밖에는 `null`이다. 잘못된 `input_held` event는 입력 오류로 거부한다. Red: test `an input_held event publishes the held input and clears it when reads resume`가 `no input is held before the first input_held event`로 실패했다. Green: 통과하며, test 파일은 181개 중 181개 통과한다.
- P108: 이 저장소는 records kit 0.0.6을 쓰며, 그 release gate는 `Closed:` 사유가 있는 닫힌 항목을 받아들인다.
- P68-1, P66-1, P70-1, P58, P61, F212.12-1-8-2-view: version 0.0.35가 수정을 담거나 항목이 말하는 pin이 없어졌으므로 hold 항목 6개를 닫았다.
- F374-5-3-terminal: publish된 version 0.0.35와 core 0.0.32가 screen 메시지의 변경 형식을 함께 담으므로 항목을 완료한다.
- P107: plugin은 VT `^0.0.23`을 요구하고 version은 0.0.35다.
- P106: view는 frame의 커서, caret, scrollback을 sidecar의 `view` event에서 받는다.
- F389-terminal: `engines.soksak`은 `^0.0.32`이고, version은 0.0.34다. image 영역은 core 0.0.32가 요구하는 `present` `copy`를 선언한다. Red: core version test가 `^0.0.31`에서 실패했다. Green: 통과한다.
- F387-terminal: `engines.soksak`은 `^0.0.31`이고, version은 0.0.33다. Red: core version test가 `^0.0.30`에서 실패했다. Green: 통과한다.
- F355-7-terminal: 0.0.25판은 plugin release의 `pnpm pack` 형태를 설치하는 첫 core release인 core `^0.0.26`과 VT `^0.0.18`을 요구한다.
- F355-4-terminal: `make pack OUT=<folder>`는 `pnpm pack`으로 release를 쓰고, release.yml은 더 이상 core release를 내려받지 않는다. core 0.0.25는 plugin의 `pnpm pack` 파일을 설치하고 `sok plugin pack`이 없기 때문이다. release는 진단 build만 읽는 `diagnostics.json`과 그 module을 담고, `@soksak/plugin-api`는 core release `v0.0.25`에 pin된다.
## 미배포

- P207: 버전이 0.0.50이다. `engines.soksak` `^0.0.45`, core release v0.0.45의 plugin API와 window-check, sidecar 범위 `^0.0.31`.
- P208: 버전은 0.0.51이다. `engines.soksak` `^0.0.46`, core release v0.0.46의 plugin API와 window-check, sidecar 범위 `^0.0.32`.
- F460-terminal: `.gitignore`가 local 출력 폴더 `/build/`를 지정한다.
- F472-terminal: 명령 이름이 하는 일을 말하고, `sok-check commands`가 이를 강제한다.
- F468-terminal: 저장소가 `event-sources.json`과 함께 kit의 `soksak-check docs`와 `soksak-check events`를 실행한다.
- F466-terminal: 저장소가 local build log와 임시 log의 인용을 보고하는 kit release를 pin한다.
- F467-terminal: 저장소가 `@soksak/kit`을 pin한다.
- F463-terminal: 저장소가 checks kit과 실행 파일 하나 `soksak-check`를 쓴다.
- F462-terminal: `engines.soksak`은 `^0.0.35`이고, version은 0.0.39이다. Red: core version test가 `^0.0.34`에서 실패했다. Green: 통과한다.
- S120-terminal: VT는 image region이 그리지 않는 terminal에 아무것도 그리지 않는 `^0.0.22`이고, version은 0.0.32이다. Red: manifest test가 `^0.0.21`에서 실패했다. Green: 통과한다.
- S118-terminal: VT는 각 shell integration 설치를 자기 임시 파일로 쓰는 `^0.0.21`이고, version은 0.0.31이다. Red: manifest test가 `^0.0.20`에서 실패했다. Green: 통과한다.
- F378-terminal: `engines.soksak`은 `^0.0.30`, VT는 `^0.0.20`이고, version은 0.0.30이다. Red: core version test와 manifest test가 이전 범위에서 실패했다. Green: 통과한다.
- P105: drag는 pointer 아래 칸이 바뀔 때만 move를 보내고, 선택 갱신이 기다리는 동안의 move는 그 갱신의 점을 바꾼다. 그래서 응답이 늦어도 빠른 drag의 하이라이트가 pointer보다 뒤처지지 않는다. Red: 새 drag test가 칸 6개에서 move 40개로 실패했다. Green: 이 test와 `pnpm test`가 통과한다.
- F374-6-2: view는 `runtime.log.levels().frame`이 `debug`를 저장할 때만 화면의 hash를 계산하고 frame record를 쓴다. 그래서 writer가 거부할 record의 화면은 hash 비용이 없다. event log의 test mock은 없어진 `enabled` 대신 `levels`를 준다. Red: 새 frame test가 실패했다. Green: 이 test와 `pnpm test`가 통과한다.
- F374-5-3-terminal: view는 각 `screen` 메시지를 `applyScreenMessage`로 적용하므로 VT S114의 변경 형식은 그것이 담은 행만 바꾼다. view는 세션을 열거나 다시 붙은 뒤와 거절한 변경 뒤에 화면을 읽고, 그 읽기에 답하는 전체 형식 전의 변경을 거절하며 각각에 `plugin.terminal.screen.refused`를 쓴다. test API는 core의 `apply` case에 답한다.
- F367-terminal: `engines.soksak`은 `^0.0.29`이고, version은 0.0.29다. Red: core version test가 `^0.0.28`에서 실패했다. Green: 통과한다.
- F364-terminal: `engines.soksak`은 `^0.0.28`이고, version은 0.0.28다. Red: core version test가 `^0.0.27`에서 실패했다. Green: 통과한다.
- F361-terminal: plugin은 VT `^0.0.19`를 요구하고, version은 0.0.27이다. Red: manifest test가 `^0.0.18`에서 실패했다. Green: 통과한다.
- F360-terminal: `engines.soksak`는 `^0.0.27`이므로 core 0.0.27이 plugin을 설치하며, version은 0.0.26다. Red: `the terminal package requires only core 0.0.27`가 `^0.0.26`에서 실패했다. Green: 통과한다.
- F355-3-4-terminal: 검사는 core의 plugin API 대신 records kit과 events kit release에서 온다. application이 설치할 때 manifest를 검증하고 registry 검사가 exposed 이름을 각 listed core와 비교하므로, view, exposure, engines, case 복사 검사와 `view-check.json`, `CORE_PLUGIN_API_DIR`를 제거했다. Red: `the checks come from the kit releases, and no check reads the plugin API of core`가 실패했다. Green: 통과하고, `make test`와 `make check`가 통과한다.
- F342-terminal: view의 exposure port는 watch 중인 status 값을 core `createExpose`가 요구하는 `changed(name, value, version)`으로 보낸다. port에 이것이 없어서 `createExpose`가 `createExpose requires the port changed function`을 던졌다. 테스트 `the exposure port sends each watched status value through the changed call of the view bridge`는 변경 전 port에서 `AssertionError: core createExpose requires the port changed function`으로 실패했고, port의 `changed`로 통과한다.
- F336-terminal: 0.0.24판은 core 0.0.25가 필요하다.
- F326-terminal: version 0.0.23은 core `^0.0.24`를 요구하고 core `v0.0.24`의 plugin API release file과 `sok`를 쓴다.
- F324-terminal: version 0.0.22은 core `^0.0.23`을 요구하고, core `v0.0.23`의 plugin API release file을 쓰며, core `v0.0.23` Tauri host application zip 안의 `sok`로 release를 pack한다.
- F272-terminal: `main`에 push하면 tag가 없을 때 `soksak-release-gate`로 선언된 version을 core release `v0.0.21`의 `sok`와 함께 release한다. `@soksak/plugin-api`에 대한 의존은 그 release의 pack 파일이다. 어떤 workflow도 core를 checkout하지 않는다.
- P104: 휠 스크롤마다 `shift`를 보낸다. Shift를 누르고 있으면 true인 boolean이므로, 마우스 보고가 켜진 동안에도 VT sidecar가 Shift로 viewport를 스크롤할 수 있다. 수정 전 코드에서는 `test/terminal.test.mjs`의 `wheel input is sent as whole scroll lines at the pointer cell and the screen reports scrollback`가 scroll body에 `shift`가 없어서 실패했고, 수정 후에는 Shift가 없으면 `shift: false`, 있으면 `shift: true`로 통과한다. `make test`는 node test 249개 중 249개를, `make check`는 검사 전체를 통과한다. `shift`를 적용하는 sidecar는 S108을 담은 VT release이며 그 release는 아직 없으므로, 그 release가 게시되기 전까지 `plugin.json`은 `^0.0.17` 최소 버전을 유지하고 이전 sidecar는 `shift`를 무시한다.
- P67: Korean 기록이 English 기록과 같은 사실을 담는다. checklist가 P64를 담고, P46 changelog 항목이 `terminal.cursor`를 code로 적으며, 0.0.11 changelog section이 P37을 담는다.
- P10: release workflow가 검증됐다. tag `v0.0.10`부터 `v0.0.14`까지 각각 `release.yml`을 성공으로 실행해 plugin archive를 게시했다.
- P90-terminal: Runtime 검증이 끝났다. core F239-134의 consumer가 각 `plugin.terminal.frame` record에 `frame`을 요구하고, retained capture의 replay가 retained source 103개를 모두 그 tuple로 join한다.
- P103: VT sidecar가 `mouse.cursor.dirty`를 보내면 page가 view 커서를 다시 적용한다. 그래서 마우스 모드가 바뀌거나 viewport가 스크롤될 때마다 `warn`으로 `sidecar.unknown`을 쓰지 않는다.
- P102: terminal view의 command가 view bridge의 `commands.register`로 handler를 등록하고, exposure port는 command에 대해 자기 선언을 보내지 않는다. core는 view command의 전달된 `command.run`을 view에 command request로 보내고 bridge는 자기 handler로만 답하므로, 전에는 terminal command마다 `view command <name> is not registered`로 답했다. 검증: `test/view-exposure-port.test.mjs`가 변경 전에는 port의 `runtime.command.register` 요청을 읽었고 변경 후 통과한다.
- P101: `terminal.paste`와 `terminal.drop`이 다시 VT sidecar의 paste 요청을 보내서, program이 bracketed paste를 켜면 paste가 괄호로 감싸진다. P86은 그것을 입력한 글로 보냈다.
- F275-terminal: `make install`이 고정된 의존성을 설치한다. 시험, 검사, build는 더 이상 설치하지 않는다.
- F274-terminal: pre-push hook은 push가 게시하는 commit message만 검사한다. 시험과 검사는 CI가 실행한다.
- P100-terminal: Contract 검사는 SDK `files` 목록이 적은 폴더 아래의
  파일을 npm처럼 공개된 것으로 읽는다.

- P99-terminal: 필수 `caret` field를 가진 cursor 오류 기대 문장과,
  idle composition인 file drop의 기대 composition을 바로잡아 `make test`가
  통과하게 한다.

- P98-1-terminal: P98 기록을 공개된 SDK source, frozen lockfile 검사와
  owner-check 결과에 맞춘다. Setup 실패와 로컬 환경 내용은 제품 기록에서
  제거한다. Documentation 및 records 검사가 통과한다.

- P98-terminal: SDK dependency와 release workflow checkout을 core API 0.0.21에
  고정하고 view-start hash를
  `e62bb03d1e02ac5f340ac05e1bf29d12665b0f859bade9446560de7d9058a42a`로 갱신한다.
  Lockfile-only resolution은 version 0.0.21과 fetched tarball integrity를
  기록하고 offline frozen lockfile-only 검사가 통과한다. 기존 view-check와
  engines-check, copied contract 52개 검사도 통과한다. Pack과 release는
  실행하지 않았다.

- P97-terminal: current SDK에 맞춰 copied view-start SHA-256과 event catalog를 정렬한다. `view-check.json`을 현재 `view-start.js` hash로 갱신하고 P95-terminal에서 page 오류가 `runtime.error`로 이동하며 producer가 사라진 `plugin.terminal.report`를 제거한다. Red: 이전 hash가 거부됐고 `make check`가 사용되지 않는 event 선언을 발견했다. Green: 현재 SDK의 `make check`에서 view literal, package validator, event catalog, copied case 52개가 통과한다. Candidate pack은 재실행하지 않았다.

- P95-terminal: terminal 소유 `runtime.log` request adapter를 제거하고 view bridge logger를 직접 사용해 event fields와 correlation ID를 보존한다. 비동기 setup 전에 page 오류를 `runtime.error`로 전달하고, logger promise에 의존하지 않고 거부된 오류 경로를 기록한다. Red: 변경 전 owner test는 bridge logger 호출이 없고 terminal 소유 `runtime.log` request가 하나 발생함을 확인했다. Green: void logger와 거부된 error route를 포함한 집중 view-context, module, diagnostics, page test가 24/24 통과한다. 테스트 UI tree는 reachable module 9개와 contract mock 2개로 빌드된다.

- P94-terminal: 성공한 `terminal.view.frames` 시작 응답에 view document의
  `performance.timeOrigin`, 즉시 읽은 `performance.now()`, 고정된 WebKit 정밀도
  상한 1 ms를 `sourceClock`으로 새로 반환한다. Red: 변경 전 owner는 observer stop
  function만 받았고, 통제된 clock이 8.25 ms에서 12.5 ms로 진행된 뒤 반복 start도
  이전 값을 반환했으며 diagnostic declaration의 미지원 `const`도 거부됐다.
  Green: mounted view 자체 clock 검사를 포함한 view-diagnostics case 일곱 개와
  manifest case 열세 개가 통과한다. 반복 start는 observer를 다시 시작하지 않고
  anchor를 갱신한다. `validateDiagnostics`는 `enum: [1]`을 수락하고 workspace SDK
  check 여섯 단계도 통과한다. Status와 stop 응답은 유지한다. Diagnostic candidate
  `0.0.21`은 SHA-256
  `34cc314d35ed433398f1efa0dac47dc5edd63f83bcfad6fd669999b6a4efc6e0`로 pack에 성공한다.

- P93-terminal: content-frame event에 `firstResizeAtMs`, `resizeAtMs`,
  `resizeCount`, `frameTimeMs`를 요구한다. Diagnostic consumer는 누락, 유한하지
  않은 값, 순서가 잘못된 timestamp, 유효하지 않은 count를 거부한다. `resizeCount`
  가 1이면 첫 시각과 최신 시각이 같아야 한다. 이후 원래 fields를 fallback 없이
  전달한다. Red: 변경 전 catalog는 새 field를 거부했고 consumer는 역순 timestamp와
  잘못된 단일 resize sample을 수락했다. Green: 집중 catalog 및 diagnostics owner
  test가 3/3 통과하고 현재 SDK `make check`의 선언된 검사가 모두 통과한다.

- P92-terminal: `plugin.terminal.view.content_frame`에 runtime이 추가하는
  `surface` field를 선언한다. Red: `surface`가 schema에 없어 실제 host event
  fixture가 `additionalProperties` 검사에서 실패했다.
  Green: 같은 payload가 유효하고 임의의 추가 field는 거부되며 집중 event test가
  3/3 통과한다. 현재 SDK의 event와 records 검사도
  통과한다. Producer와 runtime 동작은 바뀌지 않았다.

- P49.2.1: 현재 view document history 길이와 source content-frame 관찰을 위한
  명시적 진단 command를 추가한다. Observer는 요청에 따라 시작과 중지되고,
  ResizeObserver와 다음 animation frame 뒤 document root 크기를 기록하며 frame
  history를 보관하지 않는다. Red: 기존 구현에 command가 없어 owner test가
  실패한다. Green: live history 읽기, observer lifecycle, source record를 확인하는
  집중 view-diagnostics case 5개가 통과하고 manifest와 event catalog case도 통과한다.
  Application 측정은 남아 있다.

- F239-77-terminal: 일치하는 설치 diagnostic cohort로 로컬 schema-3 catalog acceptance를 완료한다. 현재 SDK가 source 11개와 pending rule 0개, event 17개를 검사하며 양쪽 host 설치본의 catalog가 source와 정확히 일치하고 application log audit을 통과한다. Public publication은 별도다.

- P91-terminal: native-input marked-range 거부 assertion을 owner 오류 문구에
  맞춘다. 덮어쓴 전체 test log에는 실패가 보존되지 않았다. Red: 집중 owner
  test의 네 subcase가 모두 실패했다. 누락 field는 정확한 preedit key 검사에서
  거부됐고 나머지는 `native input preedit markedRange`가 아닌 `IME markedRange`
  접두어를 사용했다. Green: 같은 test 네 case가
  모두 통과하며 compose status 불변과 sidecar request 부재도 확인한다. Production validation은 바뀌지 않았다.

- P90-terminal: 비동기 hash 계산 전에 수락한 native frame tuple을 캡처해
  terminal frame marker에 포함한다. 한 screen message에서 나온 두 native raster를
  구분할 수 있다. 집중 owner test 2/2가 통과했으며 runtime 검증은 남아 있다.

- P89-terminal: IME input trace에서 별도 screen-frame history를 제거한다.
  기존 performance trace는 event-size 정책에 따라 sidecar event body 전체를
  기록하며 수락된 frame의 DEBUG marker가 대응하는 session, segment, sequence를
  제공한다. Red: P88 상태에서 IME trace에 `frames` property가 노출되어 owner
  test가 실패했다.
  Green: frame observer와 bounded history를 제거한 뒤 같은 focused test가
  통과하며 native/terminal input entry와 overflow 동작은 유지된다. 영향을 받는
  diagnostic-manifest test 2개와 current-core `make check`가 통과한다.

- P88-terminal: native 및 terminal input record와 함께 수락된 모든
  screen-frame 상태를 bounded IME trace에 보존한다. Red: 변경 전 trace test는
  유효한 screen message 뒤 frame history를 반환하지 않아 실패했다. Green:
  focused trace test 1/1이 현재 frame seed, 수락한 frame snapshot, 정확한
  cursor/render/row 상태와 공유 용량 overflow 누락 수를 검증한다. Manifest
  test 12/12와 현재 core의 `make check`에서 복사 case, view, exposure, engines,
  events, records(57개 파일)가 통과한다. Application이나 activation run은 하지
  않았으며 core consumer 검증은 F239-134에 남아 있다.

- F239-77-terminal: Event name, class, level과 필수/선택 field 의미를
  유지하면서 event catalog를 schema 3 JSON Schema로 변환한다. Red: 현재
  core schema-3 reader가 schema-2 catalog의 schema와 field 형식 문제를
  보고했다. Green: 현재 core event check가 declaration 17개와 emit site
  20개를 모두 허용하고 focused catalog test와 current-core package check가
  통과한다. Runtime acceptance에는 schema-3 core와 plugin cohort의 새 설치가
  필요하다.

- P87: VT `^0.0.17`을 요구하는 terminal 0.0.21 local diagnostic candidate를
  준비한다. Red: manifest 검사에서 이전 의존 범위 `^0.0.16`을 확인했다.
  Green: manifest case 1/1이 통과하고 공식 `candidate-pack`은 copied case
  52개와 view, exposure, engines, events, records 검사를 통과한다. Installer는
  terminal 0.0.21과 VT 0.0.17을 선택하고 diagnostics module이 regular file인지
  확인한다. Terminal archive SHA-256은
  `f286666794bd606a53ae8b701a1818dae882ff9f9c027b8e4c3c2cff149ebe1b`, VT
  archive SHA-256은 `6f3b7247bd1e14cc3ce4f25717abd0f5c7ad0e69ca79b6867cf90b5e0bfa7f9c`,
  registry index SHA-256은 `b07f05cac2273648449b40bdf4df5c6e4ad28f71663656a87fee8037fa4e9d4f`이다.
  P85 index와 이전 artifact는 바뀌지 않았다. Candidate는 local 미출시 상태며
  application을 실행하지 않았다.

- P86-1: Native input transaction의 필수 focus action을 받고 `native-input`
  diagnostic projection을 `{actions, preedit, errors}`로 유지한다. Red: focus
  transaction은 거부됐고 trace input은 region event discriminator를 중복했다.
  Green: 두 focus 상태와 정확한 diagnostic 형식을 포함한 focused test 5개가
  통과한다.

- P86: 보고할 native input scope를 검증된 순서형 transaction 하나로
  소비한다. Terminal은 최종 preedit을 한 번 적용하고 VT input request 하나를
  보낸 뒤 request가 실패해도 유효한 오류를 순서대로 보고한다. Red: 변경 전
  consumer에는 transaction event listener가 없어 request를 보내지 않았고,
  request 실패 시 callback error도 누락됐다. Green: terminal focused case
  39개와 copied SDK, event, records 검사가 통과한다.

- P85: VT `^0.0.16`을 요구하는 terminal 0.0.20 local diagnostic candidate를
  준비한다. Controlled installer registry에 VT 0.0.15와 0.0.16이 있으며,
  설치는 terminal 0.0.20, VT 0.0.16과 선언된 regular module
  `ui/terminal-diagnostics.js`를 선택한다. 공식 candidate pack은 diagnostics를
  포함하고 copied contract, view, exposure, engines, events, records 검사를
  통과한다. VT 0.0.16 diagnostic binary smoke는 matching render/frame과 engine
  trace 검사 2/2를 통과한다. Registry는 plugin 5개, sidecar 2개, pack 2개를
  담는다. Terminal archive SHA-256은
  `ddc66471f614ae5650670bcfc3317238b0ddb56e9b257a245be98ecce8c4eecf`, VT
  archive SHA-256은
  `f022206b32e5b44f03a7f236bad5b47f26c6c94fc4144039359f6ed28491bb85`, registry
  index SHA-256은
  `470b5341fd45fa3097c21ecf6b380fee5aec2e6263503dd566249dca1200e885`이다. 이전
  terminal 0.0.19 archive와 P84 registry는 바뀌지 않았다. Candidate는 local이며
  미출시 상태고 application을 실행하지 않았다.

- P84: VT `^0.0.15`를 요구하는 terminal 0.0.19 local diagnostic candidate를
  준비한다. 공식 candidate pack은 `diagnostics.json`과 regular module을
  포함한다. Controlled installer registry에는 VT 0.0.14와 0.0.15가 있으며,
  설치는 terminal 0.0.19, VT 0.0.15와 `ui/terminal-diagnostics.js`를
  선택한다. Registry는 plugin 5개, sidecar 2개, pack 2개를 담는다. Terminal
  archive SHA-256은 `4b4b4c062d6920d7f166f47f111f499b7bf55fa7f1939cb064b65c876a235e60`,
  VT archive SHA-256은 `c3532df4b23a92de04cbf9eabb72e782d743d85861901b0cfe99b7158fb735ef`,
  registry index SHA-256은 `b79461cadcd9c64e5ef2b07f6cedfee4b91569be195c00a0699b1164cab122e7`이다.
  P83 cursor description은 null render metadata가 matching draw 없음을 뜻하는
  기존 의미를 유지한다. 이전 provisional archive SHA-256
  `bee9a0c57f288eb247444fbd07c1cf83c3862f236116839618c924c6181640f5`는
  보존했지만 재직렬화된 declaration에 해당 의미가 빠져 설치하지 않았다. Final
  archive는 저장소 서식과 복원한 문구를 사용한다. Candidate는 local이며 미출시
  상태고 application을 실행하지 않았다.

- P83: raw cursor 좌표를 screen hash와 public cursor field에 보존하면서 VT의
  frame-effective screen caret을 사용한다. 필수 nullable `cursor.caret`은
  상태 변경 전에 검증하고 `terminal.cursor.caret`으로 발행하며 non-null일 때만
  native input-method 배치에 사용한다. State update는 값을 null로 지우고 raw
  좌표에서 대체값을 추론하지 않는다. Red: 변경 전 코드는 raw 좌표를 사용하고
  public caret을 생략했으며 누락/격자 밖 값을 수락했다. Green: hash projection
  검사를 포함한 terminal/manifest 선택 test 14개가 통과한다. Manifest는 VT
  `^0.0.15`를 요구하며 terminal 0.0.19 candidate packaging은 P84에서 추적한다.
  Application/package build는 실행하지 않았다.

- P82: Diagnostic candidate pack은 `diagnostics.json`과 선언된 module을 항상
  포함한다. Red: 공식 installer가 terminal 0.0.17과 VT 0.0.14를 설치한 뒤
  installed-package 검사에서 declaration이 없어 실패했다. Green: 같은
  installer check가 terminal 0.0.18과 VT 0.0.14를 설치하고 declaration이
  view가 적재하는 module을 지정하며 module이 regular file인지 확인한다. 공식
  diagnostics pack은 copied contract, view, exposure, engines, events, records
  검사를 통과했고 registry build는 plugin 5개, sidecar 2개, pack 2개를 보고했다.
  Terminal archive SHA-256은
  `e06c181f7b5a81c6ced5f3a4d37eaa1e7d9a366e256624b0b09ce12fb299d500`, registry
  index SHA-256은
  `2971d9d5d7872e60a4ceeb62c4d9866b0f624036633244741f83e25244da2a56`이다.
  Candidate는 local이며 미출시 상태고 application을 실행하지 않았다.

- P79: Terminal candidate version을 0.0.16으로 설정하고 P78 committed-input
  snapshot 및 P80 input ordering을 포함한 local archive를 생성한다. 공식
  `make pack`은 core candidate 0.0.21을 사용해 copied contract, view, exposure,
  engines, events, records 검사를 통과했다. Archive SHA-256은
  `bc1b53178497000aa97055f25be3c1ee24dee6851f787f5afdd5770709aea322`이다.
  공식 installer는 0.0.13과 0.0.14가 모두 있는 registry에서 0.0.16 범위가
  둘 다 허용하므로 VT 0.0.13을 선택했다. 연결된 P81은 더 좁은 범위의 최종
  0.0.17 candidate를 준비한다. 최종 local registry는 terminal 0.0.17과 VT
  0.0.14를 사용하며 index SHA-256은
  `93fbc06fee0721d74d6582ce7fce7e165e5dd51937acd2e4f22b5dba9bcde1ae`이다.
  기존 0.0.15 release와 frozen source registry는 변경하지 않았다. Public
  tag/release는 만들지 않는다.

- P81: Terminal 0.0.17에서 VT `^0.0.14`를 요구한다. Red: 추적 official
  installer check는 두 sidecar version이 있는 같은 registry에서 terminal
  0.0.16과 VT 0.0.13을 설치해 0.0.14 assertion을 실패했다. Green: terminal
  0.0.17은 VT 0.0.14로 설치된다. Focused manifest case가 통과하고 registry
  build는 plugin 5개, sidecar 2개, pack 2개를 보고했으며 공식 `make pack`
  검사도 통과했다. Terminal package SHA-256은
  `6db6e6b537cbadfe8e4f7e1db4d631cf7f4a744c7294a36d374514b97a2e8b26`, VT
  0.0.14 SHA-256은
  `c95054417477a6a80e111265b1e84d3f514b1e7128ae46a4499287b22a80feda`이다.
  Candidate는 local이며 application 실행이나 public release는 없었다.

- P80: Native insert snapshot을 동기적으로 검증하고 region callback 순서로 queue한다.
  같은 turn의 Backspace가 bytes-plus-compose request보다 앞서지 않는다. Red:
  변경 전 handler는 Backspace를 먼저 보냈다. Green: ordering, 빈 snapshot, 동일
  snapshot, 단일 결합 전달, snapshot 누락 거부를 검증하는 terminal focused test
  4개가 통과한다. Test UI tree를 다시 만들었고 application/package build는 하지 않았다.

- P78: 확정 native insert bytes를 같은 input-document update의 strict 결과 compose snapshot과 함께 보낸다. `terminal.compose`를 해당 snapshot으로 갱신한 뒤 결합된 VT request를 queue하고, snapshot이 없는 insert는 bytes 전송 전에 거부한다. Red: 변경 전 production에서 insert request에 결과 compose snapshot이 없어 owning test가 실패했다. Green: test UI build가 module 9개와 contract mock 2개를 생성하고 terminal 및 native-input focused test 10개가 통과했다(UTF-16 marked-range 하위 case 4개를 포함해 결과 14개). Package는 미출시 상태다.

- P75-3: required-nullable render 의미를 status description에 두고 nested schema에서 지원하지 않는 `description` 항목을 제거한다. Red: 공식 diagnostics pack이 schema reader가 지원하지 않는 항목 때문에 manifest를 거부했다. Green: owning manifest test와 P77 `make check`가 통과하고 공식 diagnostics pack에 `diagnostics.json`과 필수 nullable cursor render schema가 포함된다.

- P75-2: leading cell 기준의 raw fractional CTFont/CTLine glyph bounds를 음수 좌표 또는 cell 밖 overhang이 있어도 보존한다. Cursor rectangle은 frame 절대 좌표로 raster 안에 유지한다. Red: consumer가 raw 한글 overhang을 거부했고 signed glyph-rectangle parser는 음수 absolute cursor rectangle을 수락했다. Green: owning test가 finite overhang을 수락하고 zero-width/non-finite glyph bounds와 음수 cursor rectangle을 atomic하게 거부한다. Application은 실행하지 않았다.

- P75-1: Sidecar의 cursor draw 상태와 width-2 glyph span을 맞춘다. Visible이지만 blink가 꺼진 cursor는 rectangle/color가 없고, 실제 그려지는 normal cursor는 rectangle과 effective color가 필요하다. Red: owning consumer test가 유효한 blink-off frame과 width-2 한글 glyph를 거부했다. Green: focused render metadata test가 통과했다. 원래 outside-span 거부는 S78.1이 raw un-clipped CoreText bounds를 보낸다는 점 때문에 P75-2에서 교정했다. Application은 실행하지 않았다.

- P77: 복사 case, view, exposure, engines, events, records 검사를 같은 `CORE_PLUGIN_API_DIR`에서 실행하며 기본값은 설치된 plugin API 경로다. Red: fixture SDK에서 view checker만 선택되고 나머지 네 도구는 pinned `pnpm`을 통해 실행됐다. Preflight가 없으면 checker 누락이 구체적인 경로 없이 Node module 오류로 드러났다. Green: owning check-target test 6/6이 다섯 local entry point와 경로가 명시된 누락 오류를 검증한다. Current core source로 전체 `make check`가 복사 case 52개, view literal, exposure, engines, census, event catalog, records를 통과한다. Pin과 release metadata는 바꾸지 않았다.

- P75: Sidecar의 필수 nullable screen render metadata를 screen frame, cursor, preedit과 같은 status update의 `terminal.cursor.render`로 발행한다. 화면 상태를 바꾸기 전에 render object 전체와 정확한 frame 연결을 검증하고, SDK screen hash를 호출하기 전에 terminal 전용 field를 projection에서 제거한다. State cursor 갱신은 frame과 render를 모두 지운다. Red: 변경 전 production에는 render status와 필수 field 검사가 없었고 frame에 연결된 metadata를 검증하지 않았다. Green: focused renderer/cursor-state case가 통과하고 terminal 및 manifest test가 171/171 통과한다. Plugin은 미출시 상태다.

- P76: `make check`에서 SDK view literal checker를 실행한다. Target은 설치된 `soksak-view-check` 또는 local `CORE_PLUGIN_API_DIR` override의 `view-check.js`에 `view-check.json`과 복사한 screen-message vector를 전달한다. Red: 변경 전 Makefile의 dry-run에서 command와 두 파일이 없어 owning check-target test가 실패했다. Green: `test/check-target.test.mjs` 5/5 통과. Current core source로 `make check`는 복사 계약 52개, view literal, exposure를 통과한 뒤 기존 P69 `soksak-engines` version gate에서 실패한다. SDK pin과 release metadata는 바꾸지 않는다.

- P74-1: 유효한 screen message projection 15개에서 사용하는 core 발행 screen hash case 9개를 terminal test mock에 추가한다. 동일 projection은 하나의 case를 재사용한다. Red: owning consumer test가 미등록 `screenHash` 입력 오류 15개를 보고하고 `terminal.session.error`를 설정했다. Green: 같은 test가 screen/session 오류 없이 1/1 통과하며, copied-case checker가 current core API source 기준 case 52개를 검증하고 exposure, event catalog, record 검사도 통과한다. Test UI build는 module 9개와 contract mock 2개를 해석한다. Production code, SDK pin, release는 변경하지 않았다.

- P74: 검증된 각 screen event의 frame을 그 event의 cursor, preedit과 함께 `terminal.cursor`에 한 번의 status update로 발행한다. Frame은 필수 nullable이며 frame 없는 state event가 cursor를 갱신하면 `null`로 지운다. State event는 non-null frame을 지정할 수 없다. Invalid screen frame은 이전 status를 보존하고 기존 screen 오류 경로를 따른다. Red: public frame/preedit screen case의 frame이 `undefined`였고, 후속 state cursor가 이전 frame을 보존하거나 frame을 포함한 state cursor가 이전 screen tuple을 바꿨다. Green: frame/state focused test 5개와 invalid-input status 보존, terminal/manifest test 168개가 통과한다. Current core source 기준 copied contract case 43개도 통과한다. 유효한 screen projection 15개에는 finite test mock에 hash input이 없었으며 P74-1이 이에 대응하는 core 발행 hash case 9개를 추가한다. Pinned `make check`는 별도 P69 SDK version gate에서 멈춘다. 변경은 미출시 상태다.

- P73: terminal exposure schema에서 지원하지 않는 `required`를 제거한다. 변경 전 manifest를 공식 CLI로 검사한 Red는 `terminal exposes terminal.cursor schema.preedit: unknown field required`였고, writer는 `type`, `properties`, `items`, `enum`만 허용한다. Green: 일반 및 diagnostics CLI 379 pack, manifest test 9/9, focused marked-range runtime test 7/7, candidate exposure·engines·events·records와 복사 계약 case 41개가 통과한다. pinned `make check`는 설치된 SDK 0.0.20이 `^0.0.21`을 거부하는 별도 P69 gate에서 계속 실패한다. Runtime 검증은 바뀌지 않았고 package는 release되지 않았다. CLI 빌드 로그는 보존되지 않았다.

- P72-1: IME trace test는 보내는 입력 작업 네 개마다 `terminal-input` record 하나를 기대한다. 이전 예상은 일치하는 작업이 없는 다섯 번째 record를 포함했다. Red: 원래 terminal 구현은 네 건을 기록했지만 test는 다섯 건을 기대했다. Green: focused trace test 1/1과 terminal/manifest 파일 163/163 통과. Runtime 동작은 바꾸지 않았다.

- P72: terminal은 native compose `markedRange`를 전체 compose text 기준 UTF-16 범위로 보존해 VT에 그대로 보내며 compose status와 cursor preedit 모두에 필수로 둔다. 누락·잘못된 형식·text 범위 밖·grapheme 분할 범위는 status 변경이나 input queue 전에 거부하고, 잘못된 sidecar state는 session을 변경하거나 대기 입력을 보내지 않는다. Red: 변경 전 terminal은 marked range를 버리고 잘못된 범위를 허용했으며 malformed state가 session을 변경했다. Green: focused compose, state, manifest test 9/9와 test UI build가 통과한다. terminal/manifest owning 파일은 162/163 통과다. 남은 IME trace 예상값 실패는 원래 terminal source에서도 재현되며 P72-1로 추적한다. 수정은 아직 release되지 않았다.

- P71: test-build guard가 raw test source 문자열 대신 parsed module import로 SDK dependency를 검사한다. Manifest package key는 일반 data로 허용하고 실제 SDK import는 계속 거부한다. Red: `node --test test/build-test.test.mjs`는 broad string guard가 parsing 전에 실행되어 manifest-data case와 실제 import case가 모두 실패했다. Green: build-guard와 manifest focused tests가 16/16 통과하고, `node scripts/build-test.mjs`가 test UI tree를 만든다.

- P70: Korean input method는 preedit이 그대로인 상태에서 prefix만 native insert로 commit할 수 있으므로 변경된 compose callback이 뒤따르지 않는다. terminal은 이전에 모든 insert에서 preedit을 지워 남은 입력을 잠시 표시하지 않았다. Red: `a partial native insert preserves the remaining input-method preedit`가 바꾸기 전 handler에서 actual compose `""`, expected `"ㅏㅏ"`로 실패했다. Green: handler는 compose event가 상태를 바꿀 때까지 compose를 유지한다. 같은 테스트가 insert 뒤 empty compose 순서를 검증하며, focused terminal IME 테스트 6개가 통과한다. 수정은 아직 release되지 않았으며, package와 registry release는 P70-1이 추적한다.

- P69: Terminal `0.0.15`은 `engines.soksak` `^0.0.21`을 선언한다. 공개 core `v0.0.20`은 `surface.module`을 요구하므로 terminal의 view manifest를 거부한다. Red: `test/core-version.test.mjs`가 `">=0.0.11" !== "^0.0.21"`로 실패한다. Green: 같은 test가 1/1 통과하고 현재 core `engines-check.js`가 범위를 수용한다. SDK pin, plugin version, archive, registry는 바꾸지 않았으며, 일치하는 core release가 게시될 때까지 release는 대기한다.

- P68: 필수 process display identity를 선언한 VT sidecar 0.0.12 이상을 요구하고 terminal plugin을 0.0.15로 올린다. Red: manifest test가 `^0.0.11`에서 실패했다. Green: `^0.0.12`로 통과한다.

- P66: terminal view의 primary pointer 누름은 shared exposure binder를 통해 선언된 `terminal.focus` command를 실행하여 native image region의 keyboard focus를 요청한다. 별도 view는 main document card로 pointer가 bubble되는 데 의존하지 않는다. focus 실패는 session과 surface 오류 경로에 전달하고, dispose 시 binding을 제거하며, binding 거부 시 terminal session과 composition을 해제한다. owning test 4개가 수정 전에 실패하고 수정 후 통과한다. darwin arm64와 Node 26.11.1에서 owning page test 16개와 pointer 전파 case가 통과하며, 현재 core API source를 사용한 선언된 plugin 검사가 통과한다. 수정은 미배포 상태이며(P66-1), 기존 문서 차이는 P67로 추적한다.

- P65: view 페이지는 doctype으로 시작하고 import map을 갖지 않으며, view literal은 `viewImports`를 갖지 않는다. host가 doctype 뒤에 view import map을 넣는다(core F212.12-1-10-6). Red: module 시험이 map을 가진 page에서 실패했고, core의 `checkViewPage`와 `checkViewLiteral`이 map과 `viewImports` 항목을 보고했다. Green: `make test`가 194개 중 194개를 통과하고, core의 검사가 두 파일을 받아들인다.
- P63: view는 노출 항목을 한 번만 선언한다. 진단 빌드에서 start values가 이미 diagnostics.json 항목을 담으므로 page가 다시 더하지 않아, mount가 `is declared twice`로 실패하지 않는다.
- P60: pre-push 훅이 `make push-check`를 실행한다. 이것은 ci workflow와 같이 `make test`, `make check`, push 범위의 commit message 검사를 실행한다. Red: `.githooks/pre-push`가 없었다. Green: 훅이 검사를 실행한다. `make test`는 시험 191개 중 191개를 통과하고, `make check`는 고정 SDK의 clipboard contract 파일에서 실패하며 이것은 P61이 기록한다.

- F252-terminal-1: view의 exposure port는 core createExpose가 요구하는 대로 host가 거부한 reply를 보고한다.
- F252-contract-terminal: 복사한 screen-hash 사례를 core origin/main에 맞췄다. 한 호출 사례 세 개를 table에 추가했으며, 나머지 다섯 개는 여러 호출이거나 page export가 아니어서 포괄하지 않는다.
- F252-terminal: terminal page는 문자열 `sessionId`가 없는 state event, `null`이거나 object가 아닌 `cursor`, `null`을 포함해 `{directory}`(경로 또는 null)가 아닌 origin을 거부한다. 표면의 sink는 모두 필수다. cursor가 없는 screen message는 화면을 바꾸기 전에 거부한다. 버린 `sequence.rejected` 이유는 `session.rejectedShed`에 세고, 알 수 없는 sidecar event는 `sidecar.unknown`으로 기록한다. not-found가 아닌 diagnostics 상태는 거부한다. 거부된 `runtime.log` 기록은 `where`가 `log`인 `runtime.error`로 보고한다. Red와 Green: `test/terminal.test.mjs`, `test/terminal-view.test.mjs`, `test/view-log.test.mjs`(docs/features.ko.md의 F252-terminal 참조).
- P54.1: CI와 release workflow가 `make test` 뒤에 `make check`를 실행한다. `ci.yml`에는 `make check` 단계가 없었고, `release.yml`은 `make pack`의 선행 단계로만 `make check`를 실행했다. Red: 변경 전 workflow에서 `test/workflows.test.mjs`가 실패했다(`ci.yml`의 target은 `test`, `release.yml`의 target은 `pack`). Green: 두 case가 통과한다. 고정된 release에서는 P58이 pin을 옮길 때까지 `make check`가 첫 단계에서 실패한다.

- P54.2: `test/test-script.test.mjs`가 package.json의 test command가 `test/`의 모든 test file을 하위 디렉터리까지 선택하는지 검사한다. 변경하지 않은 command `node --test test/`가 이미 중첩 test file을 선택하므로 command는 바꾸지 않았다. Red: fault injection으로 바꾼 flat glob command는 중첩 probe file `test/nested/probe.test.mjs`에서 case를 실패시켰다. Green: 변경하지 않은 command는 같은 probe file에서 case를 통과한다.

- P54.3: 복사한 core 계약 case와 view literal이 core main과 같다. `scripts/test-sdk-cases.json`의 복사 case 38개와 view-start digest는 게시된 core main 값과 같고, core main의 `checkViewLiteral`은 `view-check.json`에 차이를 내지 않는다. 파일은 바꾸지 않았다. 대조는 `CORE_PLUGIN_API_DIR`를 지정한 `make check`가 맡고, view literal의 고정된 pin에 대한 실행은 P58을 기다린다.

- F238-b-12: page는 더 이상 `runtime.log.enabled`를 부르지 않는다. 받아들인 `screen` message마다 hash를 계산해 `frame` 기록을 `runtime.log.debug`로 넘기며, class `frame`의 저장 여부는 event log의 writer가 정한다. page는 log level을 읽지 않으므로 screen message마다의 hash 비용은 level로 막히지 않는다.
- P59: release가 view page가 import하는 `ui/view-sidecar.js`를 나열하므로 설치된 release가 이를 제공한다. `test/release-files.test.mjs`는 `ui/*.js`의 모든 상대 import와 `ui/*.html`의 모든 상대 script `src`가 나열된 파일로 해석되는지 검사하며, 선언된 진단 모듈만 예외다. Red: 변경 전 `package.json`에서 테스트가 `ui/terminal-view.js -> ui/view-sidecar.js`와 `ui/view.js -> ui/view-sidecar.js`로 실패했다. Green: `make test`가 177/177 통과하고, core plugin-api 소스를 지정한 `make check`가 네 도구를 모두 통과한다.

- P57: view page가 sidecar call과 구독마다 sidecar `@soksak/sidecar-vt-alacritty`를 명시한다. sidecar port는 `ui/view-sidecar.js`로 옮겼다(P57.1). Red: 변경 전 port에서 `test/view-sidecar.test.mjs`가 `runtime.sidecar.send` params에 sidecar가 없어, `on`과 `onFailure`의 sidecar 이름이 undefined여서 실패했다. view fixture가 이름 없는 sidecar 호출을 거부하자 `test/module.test.mjs`가 9개 중 7개 case에서 실패했다. Green: `make test`가 175/175 통과한다. `make check`는 첫 단계에서 멈추는데, 고정된 release가 `contract/clipboard.json`을 게시하지 않기 때문이다(P58). 네 SDK validator는 직접 실행하면 통과한다.

- P49.4: view clipboard가 PNG payload를 서브한다. PNG 읽기는 payload의 bytes를 돌려주고, `persistPNG`는 bytes를 view의 call route로 저장하고 저장된 경로와 shell-quote된 형태를 돌려준다(core F241). view의 clipboard 항목은 `ui/view-clipboard.js`로 옮겼다.

- P49.5: terminal 소유 view-log adapter로 log correlation options를 view 경로에 전달한다. Red: input record가 native insert chain을 잃었다. Green: plugin test 170/170과 core-source 검사 통과. SDK pin과 release gate는 바꾸지 않았다.

- F238-c-23/P56.1/P56.2: `scripts/build-test.mjs`는 필수 dependency/peer를 해석할 수 없거나 도달한 UI import가 `build/test/ui` 밖으로 나가면 실패한다. 없는 optional dependency와 optional peer는 허용한다. Package resolution은 실제 경로를 따르고 package 개발 전용 dependency는 제외한다. Import regex는 Acorn으로 대체했으며 SDK mock 검사 전에 module specifier를 decode하고, non-literal dynamic import와 `require`는 fail closed한다. Red: 변경 전 build는 required graph edge와 escaped helper에 status 0을 반환했고 Unicode-escaped SDK import를 rewrite하지 않았으며 computed dynamic import도 허용했다. Green: `node --test test/build-test.test.mjs` 6/6, `pnpm test` 169/169 통과. escaped helper fixture는 실제 해석 경로에 파일이 있음을 assert한다. SDK release pin은 바꾸지 않았다.

- F238-c-13/c-18/c-19/c-21/c-23/c-28: `scripts/build-test.mjs`가 도달 가능한 `ui/`를 `build/test/`로 복사하고, 표에 적힌 API export만 core 계약에서 복사한 엄격한 one-call mock으로 바꾼다. 테스트 devDependency 도달성을 검사하고 미등록 SDK import에서 실패한다. `shellQuotePath`, `screenFromMessage`, `screenHash`용 계약 복사본은 38개이며 debug logging이 꺼져도 잘못된 rows, columns, cells, segment를 거부한다. 테스트의 binder 알고리즘을 제거했고 local registry는 terminal이 등록한 handler만 실행한다. `test/census.test.mjs`는 제거된 상태이며 `make check`가 terminal census를 맡는다. Red: 엄격한 mock이 미등록 screen 입력을 찾아내 core가 필요한 사례를 추가했다. Green: `pnpm test` 163/163, `make check CORE_PLUGIN_API_DIR=<core plugin-api source>`에서 표 비교와 제공되는 validator가 통과한다. 기본 `make check`는 설치 API pin에 `contract/clipboard.json`이 없어 막히며 `soksak-view-check`도 설치되어 있지 않다. `docs/spec/plugins.md`의 release-tag 규칙에 따라 pin, release, 대체 도구를 변경하지 않았다. c11 view-literal 비교는 열린 상태다.

- F238-c-21: SDK census CLI를 subprocess로 실행하고 일반 scanner 단언을 중복하던 `test/census.test.mjs`를 제거했다. 해당 사례는 core `packages/plugin-api/test/events-check.test.mjs`가 소유하며 `make check`가 terminal 저장소 census를 수행한다. `test/events.test.mjs`와 terminal 동작 단언은 유지했다. Green: core census tests 27/27, `make test` 163/163, core-source table override로 terminal `make check` 통과.

- P49: 표면이 자기 image region을 담는 view로 옮겨졌다(core F212.10, P49.3을 닫음). `plugin.json`은 image region과 다섯 overlay를 담은 composition `{kind: "view", page: "ui/terminal.html"}`을 선언하고 `module`은 없다. view page는 start values `window.sokSurface`를 읽고, view bridge 위에서 surface context를 만들고, surface identifier로 sidecar session을 주소하고, 선언된 status, command, dom 이름을 view exposure relay로 등록하고, `ui/terminal.js`를 바꾸지 않고 시작한다. `ui/terminal-module.js`와 page-mount context는 제거됐다. `@soksak/plugin-api`는 view bridge와 그 composition을 담은 core main의 commit에서 온다. Red: 이동 전 tree에서 `test/module.test.mjs`의 8개 view case가 실패했다(`ENOENT ... ui/terminal.html`, `Cannot find module ... ui/view.js`). Green: `make test`가 macOS 26.6 arm64에서 exposure, engines, census, catalog, record 검사와 함께 161/161 tests를 통과한다. view의 경로는 PNG clipboard의 읽기와 저장을 서브하지 않고 record의 `cids`를 싣지 않는다. 두 gap은 대기 항목 P49.4와 P49.5가 기록한다.

- P48: 새 커밋의 작성자는 `min-0-max <max@blue.tools>`다. `.mailmap`이 이전 이름 `min-median-max`를 잇고, 게시된 커밋은 다시 쓰지 않는다.

## 0.0.14 (2026-10-18)

- P47: terminal service `^0.0.11`을 요구하는 version 0.0.14를 release한다. service 0.0.11은 그려지는 surface에 대한 `image` 없는 `open`을 거부하므로, card의 tab이 가렸다가 다시 보인 terminal이 출력을 그린다. tag `v0.0.14`가 `terminal-0.0.14.tgz`를 게시한다.

## 0.0.13 (2026-10-14)

- P46: `terminal.cursor`의 drawn preedit(P45)을 담은 version 0.0.13을 release한다. tag `v0.0.13`이 `terminal-0.0.13.tgz`를 게시한다.
- P45: `terminal.cursor`가 `screen` event의 `cursor.preedit`에 service가 그린 preedit을 담는다(없으면 null). 다른 형태의 preedit은 잘못된 screen cursor로 거부된다.

## 0.0.12 (2026-10-14)

- P44: screen read의 frame(P42)을 담은 version 0.0.12를 release한다. terminal service `^0.0.10`을 요구하며, 0.0.10이 `screen` event의 `frame`을 담고, tag `v0.0.12`가 `terminal-0.0.12.tgz`를 게시한다.
- P42: `terminal.screen.read`가 `{ rows, frame }`을 돌려준다. `frame`은 가장 최근 `screen` event의 `frame`이며(이미지가 없는 표면이면 null), `frame`이 없거나 다른 모양인 `screen` event는 잘못된 screen 메시지로 거부한다.
- P43: `make hooks`가 `.githooks`를 hook 폴더로 정해, commit message의 형식이나 용어 규칙, record 규칙을 어긴 commit이 만들어질 때 거부된다.

## 0.0.11 (2026-10-13)

- P41: event 계약(P30), screen hash(P32), wheel 기록(P38.1), context menu(P39)를 담은 version 0.0.11을 release한다. tag `v0.0.11`이 `terminal-0.0.11.tgz`를 게시한다.
- P39: `surface.menu`가 제목 `복사`의 `terminal.copy`와 제목 `붙여넣기`의 `terminal.paste`를 나열하므로, terminal을 오른쪽 클릭하면 둘이 열린다.
- P40: `make test`가 record 검사 `soksak-records`를 실행하고, CI가 push된 각 commit message의 형식을 `soksak-commits`로 검사한다.
- P32.2: test가 `@soksak/plugin-api/screen-hash`를 설치된 core release 0.0.11에서 import한다. core checkout에서 그 module을 찾던 hook은 지웠다.
- P30.5: `@soksak/plugin-api`를 core release 0.0.11에서 받고 `engines.soksak`은 `>=0.0.11`이므로, manifest member `events`가 받아들여지고 `make test`가 설치된 의존성의 event 가드를 실행한다.
- P38.1: 표면이 각 wheel 제스처를 이동량, 칸 높이, 보내는 줄, 남은 이동과 함께 `plugin.terminal.wheel`로 기록하므로, scroll을 보내지 않는 제스처도 log에 남는다.
- P37: paste가 자기 표면의 마지막 selection 해제의 복사를 기다린다. sidecar는 그 해제를 보이는 raster 뒤에 복사를 보내므로, 해제 뒤의 paste가 그 선택의 text를 돌려준다.
- P36: 화면 행의 cell이 screen message에서 켜진 속성 flag를 이름으로 담는다.
- P35: 화면 행의 빈 칸과 넓은 글자의 이어지는 칸은 `ch`가 없으므로, 읽는 쪽이 다시 그 폭을 공백으로 센다.
- P33: `test/census.test.mjs`가 event도 이유도 없는 발생 source가 이 repository의 guard에서 실패함을 보인다.
- P32.6: 진단 command `terminal.screen.alter`가 다음 screen message를 page가 hash하기 전에 바꾸므로, window check가 core의 replay가 그 변경을 보고하는지 관찰한다.
- P32.5: frame event가 surface 식별자 대신 sidecar의 session을 적는다.
- P32.4: frame event가 screen message의 replay segment인 `segment`를 담는다.
- P32.3: terminal은 모든 `screen` message를 `screenFromMessage`로 검사하고 `lines` 대신 `cells`로 행을 만들며, cursor는 `col`, `row`, `visible`만 요구하고 `focused`, `shape`, `blinking`은 있을 때 검사한다. `terminal.screen.read`는 셀 행을 돌려준다. Red: golden message가 `invalid screen cursor from sidecar`로 거부됐다. macOS에서 `npm test`로 시험했다(manifest 시험은 고정된 plugin-api 때문에 변경 전후 모두 실패한다).
- P32.1: 터미널이 sidecar의 `screen` message마다 `screenFromMessage`와 `screenHash`로 hash를 계산해 gate `runtime.log.enabled` 뒤에서 event `frame`(`session`, `sequence`, `rows`, `cols`, `hash`)을 저장하고, 거부된 message는 출처 `screen`의 오류다. P31.3을 닫는다. `test/terminal.test.mjs`가 core의 golden message 7개의 hash를 재현한다.
- P31.2: event `input`과 `send`가 그것을 일으킨 입력의 `cids`를 싣는다.
- P31.1: 터미널이 `runtime.log.<level>`을 직접 호출하고, event `ime`, `input`, `send`, `send.result`, `sidecar.event`, `region`의 필드를 builder로 넘기며, emitter `ui/events.js`를 제거했다. `test/terminal.test.mjs`와 `test/events.test.mjs`가 통과하고, `soksak-events`는 선언된 event 12개와 emit site 15개를 보고한다.
- P30.4: `make test`가 `census.json`과 `events.json`으로 `soksak-events`를 실행하고, 사유 주석 9개를 `default: <reason>` 형태로 쓴다.
- P30.3: 입력마다 그 입력을 일으킨 region event의 `cids`를 사이드카에 넘기고(`sidecar.send(surface, body, cids)`), 세션을 기다린 입력도 마찬가지다. 잘못된 `cids`는 세션 오류로 보인다.
- P30.2: trace event가 plugin의 emitter를 거치고, `send.result`가 `ok`, `micros`, `error`를 적으며, 세션 gate·세션 열기·닫기·가득 찬 대기열의 입력 거절·보인 오류마다 event로 저장한다. `test/terminal.test.mjs`와 `test/module.test.mjs`가 통과한다.
- P30.1: plugin이 catalog `events.json`(`plugin.json`이 가리키고 release에 담긴다)과 emitter `ui/events.js`를 선언한다. emitter는 접두사 `plugin.terminal.`로 `context.runtime.log`에 event를 저장한다. `test/events.test.mjs` 5개 중 5개 통과.
- P29: `context.closing`이 abort되면 terminal이 사이드카 event를 무시하므로, 표면 제거 때 워크벤치가 뗀 region의 caret을 더는 설정하지 않는다.
- P28: plugin이 terminal service `^0.0.8`을 요구하고 0.0.10이 이를 담는다.
- P27: 0.0.9가 P26을 담는다.
- P26: sidecar로 보낸 모든 메시지와 그 결과, sidecar의 모든 이벤트, 이미지 영역의 모든 이벤트가 본문 전체를 담은 trace event이고, event `ime`과 `input`은 입력한 글과 모든 범위를 담는다.
- P25: 0.0.8이 P22를 담는다.
- P22: 입력기의 네이티브 콜백마다 종류와 글자 수를 담은 event `ime`을 글자 없이 performance trace에 쓴다.
- P24: 0.0.7이 P20, P21, P23을 담는다.
- P23: 교체된 terminal service는 셸이 마지막으로 알린 디렉터리에서 새 셸을 열고, 다른 컴퓨터의 디렉터리는 탭이 시작한 디렉터리로 돌아간다.
- P21: plugin이 hello 답에 version을 싣는 terminal service `^0.0.7`을 요구한다.
- P20: 재연결 동안 기다린 입력을 보존된 session이 답할 때 보내고, 각 입력(글자가 아닌 종류와 길이), session 문 변화, 큐 보내기를 performance trace에 쓴다.
- P19: 문서와 주석이 plugin, sidecar, release를 그 말로 부른다.
