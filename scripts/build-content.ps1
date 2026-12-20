param([Parameter(Mandatory=$true)][string]$ProjectRoot,[Parameter(Mandatory=$true)][string]$SiteRoot)
$ErrorActionPreference='Stop'
$source=Join-Path $ProjectRoot 'Infinite Mage Asura-Normalized Chapters 1-1277'
$manifestPath=Join-Path $source 'MANIFEST.csv'
$content=Join-Path $SiteRoot 'content';$destination=Join-Path $content 'chapters'
if(-not(Test-Path -LiteralPath $manifestPath)){throw "Chapter manifest not found: $manifestPath"}
if(Test-Path -LiteralPath $destination){throw "Generated content already exists: $destination"}
New-Item -ItemType Directory -Path $destination -Force|Out-Null
$rows=Import-Csv -LiteralPath $manifestPath|Sort-Object {[int]$_.Chapter}
$items=foreach($row in $rows){$n=[int]$row.Chapter;$m=[regex]::Match($row.'Source Volume','Volume (\d+)');[PSCustomObject]@{number=$n;title=$row.Title;file=$row.'Output File';volume=$(if($m.Success){[int]$m.Groups[1].Value}else{$null})}}
for($i=0;$i -lt $items.Count;$i++){if($null -eq $items[$i].volume){$items[$i].volume=if($i -gt 0){$items[$i-1].volume}else{1}}}
foreach($item in $items){Copy-Item -LiteralPath (Join-Path $source $item.file) -Destination (Join-Path $destination $item.file)}
$items|ConvertTo-Json -Depth 3|Set-Content -LiteralPath (Join-Path $content 'chapters.json') -Encoding utf8
Write-Output "Generated $($items.Count) chapters in $content"
