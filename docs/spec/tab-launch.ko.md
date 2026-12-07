# Tab launch

[English](tab-launch.md)

프로그램이 agent CLI인 terminal tab에는 셸이 없다. agent가 끝나면 tab의 session도 함께 끝나고, 줄을 입력할 프롬프트가 남지 않는다.
선언된 명령 `terminal.session.restart`는 그런 tab에서 같은 tab으로 새 session을 시작한다. 그래서 tab과 그 card, 그 위에 그려진
페이지([tab overlays](https://github.com/soksak-app/core/blob/main/docs/spec/plugins.ko.md#탭-오버레이))가 끝난 대화의 재개 같은 새
session을 따라간다.

## 명령

- 자기 session을 가진 tab의 surface에서 `terminal.session.restart {program?, args?, directory?}`는 launch를 받는다. core의 시작
  매개변수([start parameters](https://github.com/soksak-app/core/blob/main/docs/spec/agent-roles.ko.md#start-parameters))와
  [tab directory](tab-directory.ko.md)의 member다. 프로그램과 그 인자, 또는 `program`이 없으면 설정 `shell`의 셸을, `directory`에서,
  또는 `directory`가 없으면 origin 규칙의 디렉터리에서 시작한다. launch는 tab 시작이 검사하듯 같은 텍스트로 검사한다:
  `args require program`, `launch program must be a non-empty text`, `launch args must be an array of texts`,
  `tab directory must be an absolute path: <value>`.
- 소유 session을 보이는 tab의 surface에서 `terminal.session.restart {session}`은 core의 열린 소유 session `session`을 받고
  ([owned sessions](owned-sessions.ko.md)), tab은 그때부터 그것을 보인다.
- 다른 member는 `terminal.session.restart of a tab takes program, args and directory, not <members>`로, 소유 session의 tab이면
  `... takes session, not <members>`로 거부한다.
- session이 끝나지 않은 tab은 `the session of this tab has not ended`로, deferred tab은 restart가 호출자가 스테이지한 변수를 갖지
  않으므로([session environment](session-environment.ko.md)) `a deferred tab starts its session with terminal.session.start`로,
  restart가 도는 동안의 두 번째 restart는 `the session of this tab is restarting`으로 거부한다. 거부된 restart는 아무것도 바꾸지 않는다.

## 단계

1. page는 view call `tab.params`로 tab parameter의 member `program`, `args`, `directory` 또는 `session`을 호출의 것으로 바꾼다. 호출이
   빼는 member는 지우고, `title`과 `role` 같은 다른 member는 그대로 둔다. parameter는 restore할 때의 tab의 정체이므로, tab의
   restore는 같은 session을 시작한다.
2. 끝난 session의 surface는 마지막 화면과 image region을 지킨 채 남으므로(VT sidecar 0.0.54,
   [ended surface](https://github.com/soksak-app/vt/blob/main/docs/spec/vt-core.md#ended-surface)), 다음 session은 그 안에서 시작한다.
3. role을 가진 tab은 launch처럼 새 프로그램에 role을 준다. 자기 surface에서 `core.tab.role {tab, role: null}`과
   `core.tab.role {tab, role}`로 role을 지우고 다시 설정하므로, role은 첫 generation의 `pending`이 되고, 새 프로그램은 첫 상태를
   알릴 때 첫 메시지를 받으며, role을 확인할 때까지 reread 요청이 따른다([agent roles](agent-roles.ko.md)).
4. session의 bootstrap을 돌린다. 끝난 surface의 다음 session을 시작하는 유일한 open인 `restart: true`를 담은 launch의 `open` 또는
   소유 session의 `attach`, 그다음 화면 읽기, theme, 글꼴, 커서 정책이며, messages 폴더를 다시 등록한다.
5. 명령은 새 session이 열릴 때, 곧 sidecar의 `state` 이벤트나 attach의 답에서 `null`로 답한다. session이 열리지 않으면 sidecar의
   까닭으로 거부한다: `openFailed` 답은 `session open failed: <reason>`, [끝난 session](#ended-sessions)의 답, `sessionRunning` 답의 까닭,
   `the sidecar connection ended`, `the tab closed before its new session opened`이다.

## Ended sessions

session은 그 프로그램이나 셸이 끝날 때, tab이 보이는 소유 session이 끝날 때, 또는 아래의 답으로 끝난다.

- tab은 session의 화면을 지키고, 화면의 어느 행도 덮지 않도록 자기 띠를 차지하는 overlay `actions`의 막대에([tab actions](tab-actions.ko.md)) 안내 `세션이 끝났습니다`(element `terminal.ended`)를 보인다. deferred가
  아닌 자기 session의 tab은 버튼 `다시 시작`(element `terminal.restart`)도 보이며, 누르면 tab의 launch로 `terminal.session.restart`를
  실행한다. 소유 session의 tab에는 자기 launch가 없으므로 안내만 보인다. 그 session을 소유한 plugin은 tab에 action을 둘 수 있다
  ([tab actions](tab-actions.ko.md)). 새 session이 열리면 안내는 사라진다.
- 끝남은 tab의 오류가 아니다. 오류 표시로 아무것도 보이지 않고, session 식별자를 부르는 텍스트도 없다.
- page는 끝난 session에 입력을 보내지 않는다. 사람의 입력은 버리고 로그에 `input.ended`로 쓴다. `terminal.input`, `terminal.paste`,
  `terminal.submit` 같은 호출자의 입력은 `the session of this tab has ended`로 거부한다.

sidecar는 끝난 session의 surface를 close까지 지키고, view를 다시 불러오거나 service가 남은 채 application을 다시 시작한 뒤 그 위에서
시작한 page에 session이 끝났음을 알린다. `exit`를 보내고, page의 `open`에 `exit`로 답하며 아무것도 시작하지 않고, `configure`에
`ended`가 true인 `state` 이벤트로 답한다. page는 각 `state`의 `ended`를 `exited`로 읽으므로, page가 시작할 때마다의 open은 끝난
프로그램을 다시 시작하지 않는다. 끝난 surface의 프로그램에 대한 요청은 `{error: "sessionEnded", reason, request}`로, 실패로 actor가
끝난 surface는 `surface <id> has no live session: its surface actor has ended`로 답한다. page는 자기 surface에 대한 둘 중 어느 답이든
session의 끝으로 읽는다. `terminal.session`의 `exited`가 true가 되고, 같은 끝의 앞선 답의 오류는 해소되며, messages 폴더의 요청은
`<name>: the session of the tab has ended`로 거부되고 오류를 보이지 않으며, 이벤트 `session.ended.answer`를 한 번 쓴다.

## 바뀐 파일

- `ui/terminal.js`: 명령, 바뀔 수 있는 launch, `restart`를 담은 open, role의 다시 줌, state의 `ended`, 끝난 답.
- `plugin.json`: 0.0.54의 ended surface를 담은 VT sidecar `^0.0.55`.
- `ui/view-context.js`: `tab.replaceParams`인 view call `tab.params`.
- `plugin.json`과 `events.json`: 명령과 이벤트 `session.restart`, `session.ended.answer`.
