"""Package the verified member product; do not upload, deploy or alter live data."""
from pathlib import Path
import datetime as dt
import hashlib
import json
import re
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[1]


def sha(data):
    return hashlib.sha256(data).hexdigest()


def main():
    output = ROOT / 'dist/member-weapp'
    source = [ROOT / name for name in ['package.json', 'project.config.json', 'types/env.d.ts']] + [
        path for folder in ['src', 'config'] for path in (ROOT / folder).rglob('*') if path.is_file()]
    latest = max(path.stat().st_mtime for path in source)
    assert (output / 'app.js').stat().st_mtime >= latest, 'Native build is older than source'
    reports = {}
    for name, filename in [('scope', 'build.json'), ('browser', 'result.json'), ('nativeWxss', 'native-wxss.json')]:
        path = ROOT / 'backups/member-edition' / filename
        assert path.stat().st_mtime >= latest, f'{name} report is older than source'
        report = json.loads(path.read_text(encoding='utf-8'))
        assert report['status'] == 'passed' and not report.get('errors') and not report.get('unknown') and not report.get('failures')
        reports[name] = report
    assert len(reports['browser']['checks']) >= 16
    assert reports['browser']['liveApisUsed'] is False and reports['browser']['realPaymentsUsed'] is False
    log = ROOT / 'work/member-check.log'
    assert log.stat().st_mtime >= latest
    test_log = log.read_text(encoding='utf-8-sig')
    tests = int(re.search(r'pass\s+(\d+)', test_log).group(1))
    assert tests >= 85 and re.search(r'fail\s+0\b', test_log)
    payload = {path.relative_to(output).as_posix(): path.read_bytes() for path in output.rglob('*')
               if path.is_file() and path.suffix != '.map' and path.name != 'project.private.config.json'}
    assert reports['scope']['files'] == {name: sha(data) for name, data in payload.items()}
    assert reports['nativeWxss']['files'] == {name: sha(data) for name, data in payload.items() if name.endswith('.wxss')}
    app = json.loads(payload['app.json'].decode('utf-8'))
    assert app['pages'] == ['pages/member/index', 'pages/consumption/index', 'pages/profile/index', 'pages/wallet/index', 'pages/login/index', 'pages/legal/index']
    assert len(app['tabBar']['list']) == 3
    assert any(b'https://mp-admin.hetuonian.cn' in data for name, data in payload.items() if name.endswith('.js'))
    config = json.loads(payload['project.config.json'].decode('utf-8'))
    assert config['appid'] == 'wxce054e18303efb8a'
    release = dt.datetime.now(dt.timezone(dt.timedelta(hours=8))).strftime('%Y%m%d-%H%M%S')
    title = 'yuhetang-member-weapp-' + release
    config.update(miniprogramRoot='./', projectname=title, description='裕和堂会员查询：余额、历史消费与个人资料')
    config['setting']['urlCheck'] = True
    config['setting']['uploadWithSourceMap'] = False
    config.setdefault('packOptions', {}).setdefault('ignore', []).extend(
        {'type': 'file', 'value': name} for name in ['README.md', 'validation.json', 'SHA256SUMS'])
    payload['project.config.json'] = (json.dumps(config, ensure_ascii=False, indent=2) + '\n').encode('utf-8')
    readme = (ROOT / 'docs/member-first-release.md').read_text(encoding='utf-8')
    payload['README.md'] = readme.encode('utf-8')
    validation = {
        'releaseId': release, 'edition': 'member', 'appId': config['appid'], 'apiBase': 'https://mp-admin.hetuonian.cn',
        'sourceBaseCommit': subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip(),
        'sourceIsWorkingTreeSnapshot': bool(subprocess.check_output(['git', 'status', '--porcelain'], cwd=ROOT, text=True).strip()),
        'sourceFiles': {path.relative_to(ROOT).as_posix(): sha(path.read_bytes()) for path in sorted(source)},
        'uploadedToWechat': False, 'productionChanged': False, 'realPhoneValidated': False,
        'typecheckAndTests': {'status': 'passed', 'tests': tests}, 'verification': reports,
        'files': {name: sha(data) for name, data in sorted(payload.items())},
    }
    payload['validation.json'] = (json.dumps(validation, ensure_ascii=False, indent=2) + '\n').encode('utf-8')
    payload['SHA256SUMS'] = ''.join(sha(data) + '  ' + name + '\n' for name, data in sorted(payload.items())).encode('ascii')
    path = ROOT / 'releases' / (title + '.zip')
    path.parent.mkdir(exist_ok=True)
    with zipfile.ZipFile(path, 'x', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
        for name, data in sorted(payload.items()):
            archive.writestr(title + '/' + name, data)
    with zipfile.ZipFile(path) as archive:
        assert archive.testzip() is None
        for name, data in payload.items():
            assert archive.read(title + '/' + name) == data
        for page in app['pages']:
            for extension in ['.js', '.json', '.wxss', '.wxml']:
                assert title + '/' + page + extension in archive.namelist()
    digest = sha(path.read_bytes())
    checksum = Path(str(path) + '.sha256')
    checksum.write_text(digest + '  ' + path.name + '\n', encoding='ascii')
    note = path.with_suffix('.README.md')
    note.write_text(readme, encoding='utf-8')
    result = {'release': release, 'zip': str(path), 'sha256': digest, 'checksum': str(checksum), 'readme': str(note),
              'bytes': path.stat().st_size, 'files': len(payload), 'pages': app['pages'], 'tests': tests}
    (ROOT / 'work/member-package-result.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
