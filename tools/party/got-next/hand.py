"""Ratings set by hand for Build a Player: what a box score can't show, and the legends from before the open data starts.
Letters are S A B C D F; a dot keeps the number worked out from the stats."""
import re
key = lambda n: re.sub(r'[^a-z]', '', re.sub(r'\b(jr|sr|ii|iii|iv)\b\.?', '', str(n).lower()))
def table(t): return {key(l.rsplit(' ', 1)[0]): l.rsplit(' ', 1)[1] for l in t.strip().split('\n') if l.strip()}
# shooting, finishing, handles, passing, rebounding, defense, athletics, clutch
NBA = table('''
Stephen Curry SBSA.CBS
Klay Thompson S.DD.BCA
Kevin Durant SSAB.BAS
LeBron James BSASBASS
Kawhi Leonard AAB..SAS
Paul George A.AB.AAB
Kyrie Irving SASB.DBS
Luka Doncic BASS.CCS
Nikola Jokic BSBSSBDS
Giannis Antetokounmpo DSBBSSSA
Joel Embiid BSC.ABBB
Shai Gilgeous-Alexander BSSB.AAS
Anthony Edwards AABC.BSA
Victor Wembanyama BSBCSSSA
Jayson Tatum BABB.BBA
Jaylen Brown BABC.BAB
Devin Booker AASB.CBS
Damian Lillard SBSB.DBS
James Harden AASS.DBA
Russell Westbrook DASSACSB
Chris Paul BCSSCSBS
Derrick Rose CSSB.CSA
John Wall DASS.BSB
Ja Morant DSSA.DSA
Donovan Mitchell AASB.CSS
Trae Young BCSS.FCA
Tyrese Haliburton SBAS.CBS
Tyrese Maxey AASB.CSA
Jalen Brunson AASA.DCS
De'Aaron Fox CASB.BSS
LaMelo Ball BCSA..BB
Cade Cunningham BBSS.BBA
Paolo Banchero CABB.BAB
Franz Wagner CABC.BBB
Chet Holmgren BBCD.SB.
Evan Mobley CBCC.SAC
Jalen Williams BABB.AAA
Jalen Johnson CABB.BSC
Amen Thompson FSBBASSC
Scottie Barnes CBBB.AAB
Alperen Sengun DABA.BCB
Zion Williamson FSBC.DSB
Brandon Ingram BBBB..BB
Kyle Lowry BCABCACA
DeMar DeRozan CAAB.DAS
Jimmy Butler CAAB.AAS
Jrue Holiday BBAB.SBA
Draymond Green DCBABSBB
Rudy Gobert FAFFSSAD
Anthony Davis CSCC.SAA
Bam Adebayo CBCC.SAB
Karl-Anthony Towns SAC..DBB
Domantas Sabonis DABA.CCC
Kristaps Porzingis BBCD.BB.
Lauri Markkanen A.CD.CBB
Zach LaVine SABC.DSB
Andrew Wiggins CBCD.BSC
Austin Reaves ABAA.DDA
Jamal Murray ABAB.DBS
Desmond Bane SBBB.CCB
Darius Garland ABAA.FCB
Dyson Daniels FCBC.SAC
Alex Caruso BDCC.SBB
Lu Dort C.DF.SBC
Derrick White BCBB.ABB
OG Anunoby BCDD.SBB
Mikal Bridges BBCC.ABB
Josh Hart DBCBACBB
Marcus Smart DDCB.SBB
Matas Buzelis C.CD.BSC
Ausar Thompson FBCC.SSD
Cason Wallace BDCC.SBC
Stephon Castle DABB.AAC
Dylan Harper CAAB.BAC
Cooper Flagg CBBB.AAB
Kon Knueppel SBCB.CDB
VJ Edgecombe CBBC.ASB
AJ Dybantsa CABC.BSB
Darryn Peterson BAAB.BAB
Cameron Boozer BACB.CCB
Reed Sheppard A.BB.BCC
Deni Avdija CAAB.BBB
Norman Powell AABD.DBB
Kobe Bryant BSSB.AAS
Shaquille O'Neal FSCCSASS
Tim Duncan FSCBSSCS
Allen Iverson CSSB.BSS
Dirk Nowitzki SBCC.DDS
Steve Nash SBSSFFCA
Jason Kidd CCASASBA
Dwyane Wade DSSA.ASS
Tracy McGrady BSSA.BSA
Vince Carter BSAB.CSS
Paul Pierce BABB.BCS
Kevin Garnett CABASSAA
Ray Allen SBBC.CAS
Carmelo Anthony BSAC.DBS
Dwight Howard FSFFSSSD
Chris Bosh BABC.BBB
Pau Gasol CACB.BCB
Manu Ginobili BASA.BBS
Tony Parker DSSA.CAA
Gilbert Arenas AASB.CBS
Yao Ming BADC.BFB
Amar'e Stoudemire CSCF.CSB
Blake Griffin CSBB.CSB
DeAndre Jordan FAFFSASF
Kemba Walker BBSB.DBS
Brandon Roy BAAB.CBS
Klay Alexander Thompson S.DD.BCA
Peja Stojakovic SCDC.DDB
Kyle Korver SFFD.CFC
JJ Redick SDDD.FFC
Metta World Peace CCCC.SBB
Ron Artest CBCC.SBB
Ben Wallace FDFFSSAD
Tony Allen FCDD.SBC
Andre Iguodala CBBB.AAB
Shawn Marion CBCD.SSC
Rasheed Wallace BBCC.ABB
Chauncey Billups ABAA.BCS
Robert Horry CDFD.CCS
Rajon Rondo FBSSBABB
Isaiah Thomas AASB.FBS
DeMarcus Cousins CABB.CCC
Marc Gasol CBCB.SFB
Zach Randolph CBCD.DFB
Al Horford BBCB.ABB
Andre Drummond FADFSBAF
Jason Terry ACBB.DBA
Jamal Crawford BBSC.FBA
Nate Robinson BCAC.DSB
Jeremy Lin CBBB.CBB
Michael Jordan DAAC.BBS
Scottie Pippen CBBB.SBB
Karl Malone CSCB.BBB
John Stockton BCBSDACA
Gary Payton CBAA.ABB
Reggie Miller SCCD.DCS
Patrick Ewing DBFDCBDB
Hakeem Olajuwon DCDDBABB
David Robinson CADDABBB
Grant Hill BABB.BCB
Dikembe Mutombo FCFFSSBD
Alonzo Mourning FBFFASAB
''')
# the same, for this season only: players whose best years were a while ago
NBA_NOW = table('''
LeBron James BABSBCAA
Stephen Curry SBSA.CBS
Kevin Durant SAAB.BBS
James Harden BBASCDDB
Russell Westbrook DBBABDBC
Kawhi Leonard AAB..AAS
Paul George B.BC.BBB
Anthony Davis CACC.ABB
Jimmy Butler CBAB.ABA
Klay Thompson A.DD.CDB
Draymond Green DDBAABCB
Jrue Holiday BCBB.ACB
Damian Lillard ABAB.DBS
Kyrie Irving SASB.DBA
Chris Paul CDASDCDB
DeMar DeRozan CBBB.DBA
Rudy Gobert FBFFSABD
Joel Embiid BACB.BBB
Al Horford BDCB.BDC
Kyle Lowry CDCBDCDC
Andre Drummond FBDFSBCF
Kemba Walker C.C..D..
''')
# team, name, position (G guard, W wing, B big), season, ratings
NBA_OLD = [l.split('|') for l in '''ATL|Dominique Wilkins|W|1986|BSBDCCSA
ATL|Bob Pettit|B|1959|BACCSBBA
ATL|Pete Maravich|G|1974|ABSABDBB
ATL|Dikembe Mutombo|B|1997|FBFFSSBD
BOS|Larry Bird|W|1986|SABSABDS
BOS|Bill Russell|B|1965|FBDBSSSS
BOS|Bob Cousy|G|1957|DBSSCCCA
BOS|Kevin McHale|B|1987|BSFDBSCB
BOS|John Havlicek|W|1971|BBBBBABS
BKN|Julius Erving|W|1976|CSABASSS
BKN|Drazen Petrovic|G|1993|SBBCFCCA
BKN|Buck Williams|B|1983|FAFFSBBC
CHA|Larry Johnson|B|1993|CACBABAB
CHA|Muggsy Bogues|G|1994|DDSSFABC
CHA|Alonzo Mourning|B|1993|DAFFASAA
CHA|Dell Curry|G|1994|SDCDFDDB
CHI|Michael Jordan|G|1991|BSSBBSSS
CHI|Scottie Pippen|W|1994|CABAASSB
CHI|Dennis Rodman|B|1996|FDFCSSAC
CHI|Artis Gilmore|B|1982|DSFDSABC
CLE|Mark Price|G|1990|SCAAFDCA
CLE|Brad Daugherty|B|1992|CACBACCB
CLE|Larry Nance|B|1989|CADDASSC
DAL|Mark Aguirre|W|1984|BAACCDCB
DAL|Rolando Blackman|G|1987|BBBCDCBA
DEN|Alex English|W|1983|BSBBCCBA
DEN|Dan Issel|B|1982|BADDACDB
DEN|Fat Lever|G|1988|DBBAAABB
DEN|Mahmoud Abdul-Rauf|G|1996|SBADFDCB
DET|Isiah Thomas|G|1990|CASSDBAS
DET|Joe Dumars|G|1990|BBBBFSCA
DET|Grant Hill|W|1997|DSSAABSA
DET|Bob Lanier|B|1974|BACCSACB
GSW|Wilt Chamberlain|B|1962|FSDCSSSB
GSW|Rick Barry|W|1975|SABABACA
GSW|Tim Hardaway|G|1992|BASAFCAA
GSW|Chris Mullin|W|1991|SBBBCBDB
HOU|Hakeem Olajuwon|B|1994|CSBCSSSS
HOU|Moses Malone|B|1982|DSDFSBBA
HOU|Clyde Drexler|G|1995|CAABBASA
HOU|Calvin Murphy|G|1978|ABABFCBB
IND|Reggie Miller|G|1995|SCCCFCCS
IND|Mel Daniels|B|1971|DAFFSABB
IND|Rik Smits|B|1996|BBFFCCFB
LAC|Bob McAdoo|B|1975|ASCDSBAA
LAC|Randy Smith|G|1977|BABBCBSB
LAL|Magic Johnson|G|1987|BSSSABAS
LAL|Kareem Abdul-Jabbar|B|1977|CSCBSSBS
LAL|Jerry West|G|1970|ASAACSAS
LAL|Elgin Baylor|W|1961|CSABSBSA
LAL|James Worthy|W|1988|CSBCCCAS
MEM|Mike Bibby|G|2001|BCBBFDCB
MEM|Shareef Abdur-Rahim|B|2000|CACCACBC
MIA|Alonzo Mourning|B|2000|DAFFASSA
MIA|Tim Hardaway|G|1997|BBSAFCBS
MIA|Glen Rice|W|1995|SBCDCDBB
MIL|Kareem Abdul-Jabbar|B|1972|CSDBSSAS
MIL|Oscar Robertson|G|1971|BASSBBBA
MIL|Sidney Moncrief|G|1983|CABBCSSB
MIL|Glenn Robinson|W|2001|BBCDCCCB
MIN|Christian Laettner|B|1993|BBDCBCDB
MIN|Isaiah Rider|G|1996|BBBDDDSB
NOP|Baron Davis|G|2001|CBSBDBSB
NOP|Jamal Mashburn|W|2001|BBBBBCCB
NYK|Patrick Ewing|B|1990|CSFFSSAA
NYK|Willis Reed|B|1970|CADFSABS
NYK|Walt Frazier|G|1970|BASACSBS
NYK|Bernard King|W|1985|BSBCCDAA
NYK|John Starks|G|1994|BCBBFABB
OKC|Gary Payton|G|1996|CBSADSAA
OKC|Shawn Kemp|B|1996|DSDFSASB
OKC|Spencer Haywood|B|1973|CADFSBSB
ORL|Penny Hardaway|G|1996|BASACASA
ORL|Shaquille O'Neal|B|1995|FSCDSASB
ORL|Nick Anderson|W|1995|BBCCCBBC
PHI|Wilt Chamberlain|B|1967|FSDASSSA
PHI|Julius Erving|W|1981|DSABBASS
PHI|Moses Malone|B|1983|DSDFSABS
PHI|Charles Barkley|B|1988|CSBBSCSA
PHI|Maurice Cheeks|G|1983|DBBAFSBB
PHX|Charles Barkley|B|1993|CSBASCAS
PHX|Kevin Johnson|G|1990|CSSSFCSA
PHX|Dan Majerle|W|1993|ACDCCASB
PHX|Walter Davis|G|1978|AABBCCAA
POR|Clyde Drexler|G|1990|CSABAASA
POR|Bill Walton|B|1977|DADASSCB
POR|Terry Porter|G|1991|ABAAFCCA
SAC|Mitch Richmond|G|1995|SABCCBBB
SAC|Chris Webber|B|2001|CABACBAC
SAC|Oscar Robertson|G|1964|BSSSABAS
SAC|Tiny Archibald|G|1973|CSSSFDAB
SAS|David Robinson|B|1995|CSCCSSSB
SAS|George Gervin|G|1980|BSADCCAS
SAS|Sean Elliott|W|1996|ABCCCBBA
TOR|Vince Carter|W|2001|ASABBCSA
TOR|Damon Stoudamire|G|1997|BCAACDBB
UTA|Karl Malone|B|1997|CSCBSAAB
UTA|John Stockton|G|1990|ABSSFSCS
UTA|Pete Maravich|G|1977|ASSBCDBA
UTA|Adrian Dantley|W|1984|CSBCCDCB
WAS|Wes Unseld|B|1969|FCFBSACB
WAS|Elvin Hayes|B|1975|CADFSSAB
WAS|Earl Monroe|G|1969|BASBDDBA
WAS|Gheorghe Muresan|B|1996|FAFFBBFD'''.split('\n')]
NBA_OLD = [[a, b, c, int(d), e] for a, b, c, d, e in NBA_OLD]
# arm, accuracy, deep ball, decisions, pocket, legs, vision, clutch
QB = table('''
Patrick Mahomes S.A.AASS
Josh Allen S.A.ASAS
Joe Burrow BSA.CBSS
Lamar Jackson A.ABBSSA
Jalen Hurts B.S..S.A
Matthew Stafford S.S..FSS
Aaron Rodgers S.SS.BSS
Tom Brady BSBSSFSS
Peyton Manning BSASSFSA
Drew Brees CSASSDSS
Brett Favre S.S..CAA
Michael Vick S.A..SBA
Cam Newton S.B..S.A
Ben Roethlisberger A.AC.CAS
Russell Wilson A.SA.AAS
Eli Manning B.A..DBS
Philip Rivers BAS..FAB
Kurt Warner BSSC.FSS
Donovan McNabb A.B..A.A
Steve McNair AB...A.S
Daunte Culpepper S.S..A..
Tony Romo BAA..BAB
Andrew Luck A.A..BAS
Matt Ryan BAAB.DAB
Joe Flacco S.A..F.A
Jay Cutler S.B..C.C
Justin Herbert SAA..BAB
Trevor Lawrence A.B..B.B
C.J. Stroud BAAA...B
Jayden Daniels BAA..S.S
Caleb Williams S.A..A.S
Drake Maye SSS..ASA
Bo Nix B....A.A
Dak Prescott B.....AB
Jared Goff BSA..FAB
Brock Purdy CAAB.BSA
Baker Mayfield A....B.A
Jordan Love A.A..C.B
Kyler Murray A....S.B
Justin Fields A....S.C
Anthony Richardson S.A..S.C
Tua Tagovailoa CSA..FAC
Geno Smith A....C.B
Sam Darnold A.A..C.B
Kirk Cousins BAA..DAB
Steve Young BS.A.SSA
Dan Marino S.SBSFSS
Troy Aikman A......A
John Elway S....B.S
Fernando Mendoza BA.....B
Jaxson Dart B....A.B
Cam Ward A.B..B.B
Bryce Young CB...B.A
''')
NFL_NOW = table('''
Aaron Rodgers B.BB.FAB
Travis Kelce DAACCBBA
Cooper Kupp CAADB.CA
Davante Adams CAABDSCA
Khalil Mack AABA.A.D
Derrick Henry BSADDBB.
Von Miller B.BD.BB.
Christian McCaffrey BASAS...
Mike Evans CAACDABB
DeAndre Hopkins DAACDBCB
Stefon Diggs CSACCCDA
Keenan Allen DAADDCCA
Zach Ertz DBCDDABB
Austin Ekeler CDBCB...
Aaron Jones CBAAB...
Bobby Wagner .BBSS.A.
Matthew Stafford A.S..FSS
Cameron Jordan BA.A..B.
''')
# speed, power, vision, moves, hands, big plays, ball security, workload
RB = table('''
Derrick Henry ASS.D.B.
Saquon Barkley SASSBS..
Christian McCaffrey AASSS...
Bijan Robinson BBSSA.B.
Jahmyr Gibbs SCASAS..
Barry Sanders S..SB...
Adrian Peterson SSSSCSD.
LaDainian Tomlinson ASSSSS..
Marshall Faulk SBSSSS..
Marshawn Lynch BSAS....
Le'Veon Bell CBSSS...
Alvin Kamara BBASS...
Ezekiel Elliott BAS.....
Todd Gurley AAA..A..
Jamaal Charles SCSSAS..
Chris Johnson SDASBS..
Walter Payton BSSSB...
Emmitt Smith CBS.....
Edgerrin James BAS.A...
Priest Holmes BBS.S...
Shaun Alexander BBS.D...
LeSean McCoy ABAS....
Frank Gore CAS.....
Steven Jackson BSA.A...
Fred Taylor SAAA.S..
Jerome Bettis FSB.F...
Tiki Barber BCSASA..
Clinton Portis ABAA.A..
Nick Chubb ASSA.S..
Jonathan Taylor SAS..S..
Josh Jacobs CAAA....
De'Von Achane SDASAS..
James Cook ACAA.A..
Kyren Williams DBA.....
Ashton Jeanty BAASB...
Kenneth Walker ABBA....
Reggie Bush SDBSS...
Darren Sproles ADBSS...
Austin Ekeler BCBAS...
Aaron Jones BBAAA...
Jeremiyah Love SBABAA..
''')
# speed, hands, routes, deep threat, after catch, red zone, size, getting open
WR = table('''
Randy Moss SAAS.S.S
Terrell Owens ABAASS.A
Calvin Johnson SSASBS.B
Larry Fitzgerald BSSBCS.A
Marvin Harrison ASSA...S
Jerry Rice BSS.A...
Tim Brown BAS.....
Cris Carter .SS..S..
Andre Johnson SAAABB.A
Steve Smith SAASSB.A
Antonio Brown ASSAAA.S
Julio Jones SSSSAB.S
Tyreek Hill SBASSB.S
Davante Adams BSS..S.S
Justin Jefferson ASSSB..S
Ja'Marr Chase ASASSS.A
CeeDee Lamb BAS.A..A
Amon-Ra St. Brown CSSCB..S
Puka Nacua BSS.SB.S
Tee Higgins BA.A.A.B
A.J. Brown ABAASB.A
Mike Evans BABA.S.B
DeAndre Hopkins CSS..A.A
Odell Beckham SSSSSS.S
Stefon Diggs BSS....S
Cooper Kupp CSS.S..S
Keenan Allen DSS....S
Michael Thomas CSSC...A
DK Metcalf SCBAB..C
Chad Johnson AASA...S
Chad Ochocinco AASA...S
Reggie Wayne BSS....A
Torry Holt SSSS...A
Isaac Bruce AAS....A
Hines Ward .SA....B
Anquan Boldin DSA.S..C
Brandon Marshall .SA.A..B
Dez Bryant BSB..S.B
A.J. Green ASSA...A
Jordy Nelson AAAA...A
Wes Welker CASF...S
Julian Edelman BBA....S
DeSean Jackson SBBSS..B
Tony Gonzalez CSS..S.A
Rob Gronkowski BSAASS.A
Travis Kelce BSS.SA.S
Antonio Gates CSS..S.A
Jason Witten DSA....B
George Kittle ASAAS..A
Trey McBride BSA....A
Brock Bowers ASAAS..A
Sam LaPorta BAA....B
Mark Andrews .SA..A.B
Shannon Sharpe ASAA...A
Jaxon Smith-Njigba BSSSB..S
Malik Nabers SASAS..S
Drake London CSA....A
Garrett Wilson AAS....S
Nico Collins BAAAB..B
Brian Thomas SBBSB..B
Marvin Harrison Jr. AAAA...B
Rome Odunze BAA....B
Tetairoa McMillan BAAA...B
Travis Hunter SSA....A
Terry McLaurin SAAS...B
Tyler Warren BAA.S..B
Colston Loveland BAA....B
Emeka Egbuka BAA....A
Luther Burden AB..S..B
Carnell Tate AAAA...B
Ladd McConkey ABA....S
Zay Flowers AB..A..A
Chris Olave AAAA...A
Jaylen Waddle SABA...A
''')
# pass rush, power, speed, run stopping, tackling, takeaways, motor, size
ED = table('''
Myles Garrett SSSA.ASS
T.J. Watt SAAA.SS.
Micah Parsons SASB.AS.
Aaron Donald SSASBAS.
J.J. Watt SSASASSS
Khalil Mack SSAS.SS.
Von Miller SBSB.SA.
Lawrence Taylor SSSSSSSB
Michael Strahan SS.S..S.
Julius Peppers SASAASAS
DeMarcus Ware SASB.SS.
Dwight Freeney SBSD.SA.
Jared Allen SBAA..S.
Warren Sapp SSBA..A.
Jason Taylor SBAAASS.
Terrell Suggs SAAS.AA.
James Harrison SSBSASS.
Nick Bosa SSAA..S.
Joey Bosa SSBA..S.
Maxx Crosby AAASS.S.
Aidan Hutchinson SAAB.ASS
Danielle Hunter SAAB..AS
Trey Hendrickson SAA...S.
Will Anderson SASA..S.
Ndamukong Suh AS.S..A.
Geno Atkins ASBA..A.
Chris Jones SSBB..AS
Jalen Carter ASBA..B.
Abdul Carter A.S...A.
Brian Burns S.S...A.
Cameron Jordan AA.A..S.
Von Miller SBSB.SA.
Clay Matthews SAAB..S.
Ray Lewis .SASS.S.
Patrick Willis .ASSS.S.
Luke Kuechly .BASS.S.
Brian Urlacher .ASASAS.
Derrick Brooks .BASSAS.
Jevon Kearse SBS..S..
Simeon Rice S.S..S..
John Abraham S.S..S..
Robert Mathis SCAC.SA.
Elvis Dumervil SAAC.SA.
Justin Houston SAAA.AA.
Chandler Jones S.AB.SA.
Fred Warner .BASSAS.
Jared Verse ASAB..S.
''')
# coverage, ball hawk, tackling, speed, size, run support, blitzing, big plays
DB = table('''
Champ Bailey SSBS....
Darrelle Revis SAAA....
Charles Woodson SSSA.AAS
Ed Reed ASBABC.S
Troy Polamalu BABSCSAS
Deion Sanders SSDS...S
Richard Sherman SSBBSC.B
Jalen Ramsey SABSABBB
Patrick Peterson SABSA..A
Stephon Gilmore SAAA...A
Asante Samuel SSF....A
Ronde Barber BABB.ASS
Aqib Talib SA.B...S
Marcus Peters BSD....S
Xavien Howard ASC....A
Trevon Diggs BSD....A
Sauce Gardner SCBSS...
Pat Surtain SBAAS..B
Derek Stingley SSBS...B
Earl Thomas ABAS...A
Kam Chancellor BCSCSSBA
Eric Berry BABA.ABS
Eric Weddle BAA..A..
Sean Taylor BBSASS.A
Brian Dawkins BASB.SSS
John Lynch CCSC.SAB
Rodney Harrison CBS..SSB
Ty Law SSAC...A
Antoine Winfield .BS..S..
Tyrann Mathieu BABB.BAA
Jamal Adams CDSA.SSB
Budda Baker CCSA.SB.
Kyle Hamilton ABSBSSAB
Derwin James BCSASSSB
Minkah Fitzpatrick BAAB...S
Xavier McKinney ASA....A
Kerby Joseph BSB....B
Jessie Bates BAA....A
Devin Hester .BDS...S
Quinyon Mitchell SBASA...
Cooper DeJean ABSA..BA
Denzel Ward SBBS....
Jaire Alexander SBBS....
Marshon Lattimore SBAS....
Nnamdi Asomugha S..A....
Malcolm Butler B..B...S
Joey Porter SCBAA...
Christian Gonzalez SBASA...
Devon Witherspoon ACSA.SA.
Nick Emmanwori BBSSSSA.
Caleb Downs BASA.SB.
''')
NFL_OLD = [l.split('|') for l in '''SF|Joe Montana|QB|1989|BSASABSS
SF|Steve Young|QB|1994|BSAASSSA
MIA|Dan Marino|QB|1984|SASBSFSA
DEN|John Elway|QB|1997|SBABCASS
DAL|Troy Aikman|QB|1993|ASABBDAS
DAL|Roger Staubach|QB|1977|AAABCAAS
GB|Bart Starr|QB|1966|BABABCAS
GB|Brett Favre|QB|1996|SBSCBBSS
BUF|Jim Kelly|QB|1990|AABCBCAA
PIT|Terry Bradshaw|QB|1978|SCSDCBBS
BAL|Johnny Unitas|QB|1959|SASBCCSS
IND|Johnny Unitas|QB|1967|SABBCDSS
MIN|Fran Tarkenton|QB|1975|CABBBSAA
MIN|Randall Cunningham|QB|1998|SASBCAAA
PHI|Randall Cunningham|QB|1990|SCADDSBA
HOU|Warren Moon|QB|1990|SASCBCAB
TEN|Warren Moon|QB|1990|SASCBCAB
CIN|Boomer Esiason|QB|1988|BBSCBCAB
LAC|Dan Fouts|QB|1981|AASCBFSB
CLE|Otto Graham|QB|1953|BABBCBSS
NYG|Phil Simms|QB|1986|BBBCDDBS
NYJ|Joe Namath|QB|1968|SCSDCDBS
WAS|Joe Theismann|QB|1983|BBBBCBAA
WAS|Sammy Baugh|QB|1947|ASBCCCSA
SEA|Dave Krieg|QB|1986|BBACCCBB
LV|Ken Stabler|QB|1976|BSADCCAS
CHI|Sid Luckman|QB|1943|BBSCCDSA
DET|Bobby Layne|QB|1957|BCBDCBBS
JAX|Mark Brunell|QB|1996|BBBCCAAB
NO|Archie Manning|QB|1978|ACBDFABC
LA|Kurt Warner|QB|1999|ASSBCFSS
CHI|Walter Payton|RB|1977|BSSSBAAS
DET|Barry Sanders|RB|1997|SBASBSBS
DAL|Emmitt Smith|RB|1995|CASBBBSS
DAL|Tony Dorsett|RB|1981|SCASBSDA
CLE|Jim Brown|RB|1963|SSSSBSCS
LV|Bo Jackson|RB|1989|SSBACSCD
LV|Marcus Allen|RB|1985|BASASBBS
LA|Eric Dickerson|RB|1984|SASACSDS
IND|Eric Dickerson|RB|1988|ASSACADS
BUF|O.J. Simpson|RB|1973|SBSSCSCS
BUF|Thurman Thomas|RB|1991|BBASSABA
TEN|Earl Campbell|RB|1980|BSAACACS
HOU|Earl Campbell|RB|1979|BSAACACS
DEN|Terrell Davis|RB|1998|ASSABSAS
KC|Christian Okoye|RB|1989|BSCDFBCS
WAS|John Riggins|RB|1983|DSBDFDAS
PIT|Franco Harris|RB|1976|CAABCBBS
NYJ|Curtis Martin|RB|1998|CBABABSS
NO|Ricky Williams|RB|2001|CSBBBCDS
GB|Jim Taylor|RB|1962|CSABCCAA
SF|Roger Craig|RB|1985|BBBBSCCA
MIA|Larry Csonka|RB|1973|FSACFDAA
SF|Jerry Rice|WR|1995|BSSSSSBS
SF|John Taylor|WR|1989|BBBASCCB
SEA|Steve Largent|WR|1985|DSSBCABS
DAL|Michael Irvin|WR|1995|CASBBCAA
MIN|Cris Carter|WR|1995|CSSBCSAA
LV|Tim Brown|WR|1997|BASBBCBA
LV|Fred Biletnikoff|WR|1968|DSSBDCCA
GB|Sterling Sharpe|WR|1992|BSSASSBA
GB|Don Hutson|WR|1942|SSSSASCS
BUF|Andre Reed|WR|1989|BBABSBBA
WAS|Art Monk|WR|1984|CSABBCAA
WAS|Gary Clark|WR|1991|ABASBBFA
PIT|Lynn Swann|WR|1975|ASASBACB
PIT|John Stallworth|WR|1984|AABSBACB
MIA|Paul Warfield|WR|1971|SASSASCS
MIA|Mark Clayton|WR|1984|BASSBSFA
CHI|Mike Ditka|WR|1961|CABBSASB
ATL|Andre Rison|WR|1993|AAABBSCA
DEN|Shannon Sharpe|WR|1996|ASABABAA
DEN|Rod Smith|WR|2000|BABBABBB
LA|Isaac Bruce|WR|1995|AASSBACS
JAX|Jimmy Smith|WR|1999|BASABBBS
KC|Otis Taylor|WR|1971|ABASAAAB
LAC|Kellen Winslow|WR|1981|BSABAASA
LAC|Lance Alworth|WR|1965|SSSSASCS
CLE|Ozzie Newsome|WR|1984|CSABBCAB
NE|Ben Coates|WR|1994|DSBCBASB
NYG|Lawrence Taylor|ED|1986|SSSSASSB
NYG|Harry Carson|ED|1984|CADSSBAA
CHI|Dick Butkus|ED|1965|DSCSSSSB
CHI|Mike Singletary|ED|1985|CABSSBSC
CHI|Richard Dent|ED|1985|SAABCSAA
PHI|Reggie White|ED|1987|SSASBASS
GB|Reggie White|ED|1998|SSBSCASS
BUF|Bruce Smith|ED|1990|SAAABASA
KC|Derrick Thomas|ED|1990|SBSCCSAB
MIN|Alan Page|ED|1971|SASABASB
MIN|John Randle|ED|1997|SAABCBSC
PIT|Joe Greene|ED|1972|SSBSBBSS
PIT|Jack Lambert|ED|1976|CACSSSSB
PIT|Kevin Greene|ED|1994|SAABBASB
LA|Deacon Jones|ED|1967|SSSABBSA
DAL|Randy White|ED|1978|SSAABBSB
DAL|Charles Haley|ED|1994|SAABCAAA
SF|Charles Haley|ED|1990|SAABCAAA
LV|Howie Long|ED|1984|ASBABBSS
WAS|Dexter Manley|ED|1986|SASBCBBB
NO|Rickey Jackson|ED|1987|AAAABSAB
NO|Pat Swilling|ED|1991|SBABCSAC
LAC|Junior Seau|ED|1994|BASSSASB
LAC|Leslie O'Neal|ED|1992|SBACCBAA
SEA|Cortez Kennedy|ED|1992|ASBSBBAA
DEN|Neil Smith|ED|1997|ABACCBAS
CLE|Clay Matthews Sr.|ED|1984|BABABBSB
MIA|Jason Taylor|ED|2006|SBAAASSS
DAL|Deion Sanders|DB|1995|SSFSBDFS
ATL|Deion Sanders|DB|1993|SSFSBDFS
SF|Ronnie Lott|DB|1986|BSSBBSAS
SF|Deion Sanders|DB|1994|SSFSBDFS
PIT|Rod Woodson|DB|1993|SSASBAAS
PIT|Mel Blount|DB|1975|SSABSBCA
WAS|Darrell Green|DB|1991|SBBSFCCA
KC|Emmitt Thomas|DB|1974|ASBBBCDA
LV|Mike Haynes|DB|1984|SBBASCDA
LV|Willie Brown|DB|1973|SABBBCDA
LA|Night Train Lane|DB|1952|ASSASBDS
DET|Night Train Lane|DB|1962|ASSAAADA
CHI|Gary Fencik|DB|1981|BABCBBCB
ARI|Aeneas Williams|DB|1994|SSBABCCS
ARI|Larry Wilson|DB|1966|BSACCAAA
SEA|Kenny Easley|DB|1984|BSSBAABA
DEN|Steve Atwater|DB|1990|BCSBSSBB
MIN|Paul Krause|DB|1975|ASCBADFB
PHI|Eric Allen|DB|1993|ASBADCDS
GB|Herb Adderley|DB|1965|SAABBBDS
GB|LeRoy Butler|DB|1996|BBSBBSSB
NE|Mike Haynes|DB|1976|SSBASCDS'''.split('\n')]
NFL_OLD = [[a, b, c, int(d), e] for a, b, c, d, e in NFL_OLD if not (a == 'HOU' and d < '2002')]
NFL_TEAMS = [('ARI', 'Arizona Cardinals', '97233f'), ('ATL', 'Atlanta Falcons', 'a71930'), ('BAL', 'Baltimore Ravens', '3a2a8c'), ('BUF', 'Buffalo Bills', '00338d'), ('CAR', 'Carolina Panthers', '0085ca'), ('CHI', 'Chicago Bears', '0b1f4a'), ('CIN', 'Cincinnati Bengals', 'fb4f14'), ('CLE', 'Cleveland Browns', '5a2d0c'), ('DAL', 'Dallas Cowboys', '14356b'), ('DEN', 'Denver Broncos', 'e0480f'), ('DET', 'Detroit Lions', '0076b6'), ('GB', 'Green Bay Packers', '203731'), ('HOU', 'Houston Texans', '0a2342'), ('IND', 'Indianapolis Colts', '1c3f8f'), ('JAX', 'Jacksonville Jaguars', '006778'), ('KC', 'Kansas City Chiefs', 'd0142c'), ('LV', 'Las Vegas Raiders', '26282b'), ('LAC', 'Los Angeles Chargers', '0080c6'), ('LA', 'Los Angeles Rams', '1a3fa0'), ('MIA', 'Miami Dolphins', '008e97'), ('MIN', 'Minnesota Vikings', '4f2683'), ('NE', 'New England Patriots', '12305e'), ('NO', 'New Orleans Saints', '9c8448'), ('NYG', 'New York Giants', '1b3a9c'), ('NYJ', 'New York Jets', '125740'), ('PHI', 'Philadelphia Eagles', '004c54'), ('PIT', 'Pittsburgh Steelers', 'c99700'), ('SF', 'San Francisco 49ers', 'aa1111'), ('SEA', 'Seattle Seahawks', '1f4d7a'), ('TB', 'Tampa Bay Buccaneers', 'c8102e'), ('TEN', 'Tennessee Titans', '3b7fc4'), ('WAS', 'Washington Commanders', '6b1f2a')]
# how tall, how fast, how high: basketball players the roster files don't cover, plus a few whose legs are what they're known for.
# name, height, speed, bounce (a dot leaves it to the stats)
BODY = {}
for l in """Dominique Wilkins 6-8 A S|Bob Pettit 6-9 C C|Pete Maravich 6-5 A C|Dikembe Mutombo 7-2 F B|Josh Smith 6-9 B S|Shareef Abdur-Rahim 6-9 C B|Paul Millsap 6-7 C C|Antoine Walker 6-9 C D|Joe Johnson 6-7 C C|Julius Erving 6-7 S S|Drazen Petrovic 6-5 C D|Buck Williams 6-8 C B|Vince Carter 6-6 A S|Jason Kidd 6-4 A C|Deron Williams 6-3 B C|Devin Harris 6-3 S B|Larry Bird 6-9 D D|Bill Russell 6-10 B S|Bob Cousy 6-1 B D|Kevin McHale 6-10 D C|John Havlicek 6-5 A B|Paul Pierce 6-7 C C|Isaiah Thomas 5-9 S C|Kevin Garnett 6-11 B A|Rajon Rondo 6-1 S C|Larry Johnson 6-7 B A|Muggsy Bogues 5-3 S C|Alonzo Mourning 6-10 D A|Dell Curry 6-4 C D|Kemba Walker 6-0 S C|Al Jefferson 6-10 F D|Gerald Wallace 6-7 A S|Stephen Jackson 6-8 C C|Dwight Howard 6-10 C S|Jason Richardson 6-6 A S|Gordon Hayward 6-7 C B|Michael Jordan 6-6 S S|Scottie Pippen 6-8 A S|Dennis Rodman 6-7 B A|Artis Gilmore 7-2 F B|Derrick Rose 6-2 S S|Pau Gasol 7-0 D C|Joakim Noah 6-11 C B|Jalen Rose 6-8 C C|Mark Price 6-0 B D|Brad Daugherty 7-0 F D|Andre Miller 6-3 D F|Ricky Davis 6-7 A S|Mark Aguirre 6-6 D C|Rolando Blackman 6-6 B B|Dirk Nowitzki 7-0 D F|Monta Ellis 6-3 S B|Steve Nash 6-3 B F|Michael Finley 6-7 A A|Josh Howard 6-7 B B|Alex English 6-8 B C|Dan Issel 6-9 D D|Fat Lever 6-3 A B|Mahmoud Abdul-Rauf 6-1 A D|Allen Iverson 6-0 S A|Carmelo Anthony 6-8 C C|Nick Van Exel 6-1 A D|Marcus Camby 6-11 C A|Ty Lawson 5-11 S C|Chauncey Billups 6-3 C D|Isiah Thomas 6-1 S B|Joe Dumars 6-3 B C|Grant Hill 6-8 A A|Bob Lanier 6-11 F D|Blake Griffin 6-9 B S|Jerry Stackhouse 6-6 A A|Ben Wallace 6-9 C A|Greg Monroe 6-11 F D|Wilt Chamberlain 7-1 A S|Rick Barry 6-7 B C|Chris Mullin 6-7 D D|Baron Davis 6-3 S S|David Lee 6-9 D C|Gilbert Arenas 6-4 A B|Hakeem Olajuwon 7-0 B S|Moses Malone 6-10 D B|Clyde Drexler 6-7 S S|Calvin Murphy 5-9 S B|Tracy McGrady 6-8 A S|Yao Ming 7-6 F F|Steve Francis 6-3 A S|Reggie Miller 6-7 B D|Mel Daniels 6-9 D C|Rik Smits 7-4 F F|Victor Oladipo 6-4 S A|Jermaine O'Neal 6-11 C A|Danny Granger 6-9 C C|Metta World Peace 6-7 C C|Jeff Teague 6-3 A B|Bob McAdoo 6-9 B B|Randy Smith 6-3 S A|Elton Brand 6-8 D C|Chris Kaman 7-0 F D|Lou Williams 6-1 B D|Magic Johnson 6-9 B C|Kareem Abdul-Jabbar 7-2 D B|Jerry West 6-3 A B|Elgin Baylor 6-5 A S|James Worthy 6-9 S A|Kobe Bryant 6-6 A S|Shaquille O'Neal 7-1 C A|Mike Bibby 6-2 B D|Zach Randolph 6-9 F F|Marc Gasol 7-1 F F|Rudy Gay 6-8 B S|Glen Rice 6-8 C C|Dwyane Wade 6-4 S S|Hassan Whiteside 7-0 D A|Lamar Odom 6-10 B C|Goran Dragic 6-3 A C|Oscar Robertson 6-5 B B|Sidney Moncrief 6-4 A S|Glenn Robinson 6-7 C C|Sam Cassell 6-3 C D|Michael Redd 6-6 C C|Andrew Bogut 7-0 F C|Ray Allen 6-5 A A|Christian Laettner 6-11 D C|Isaiah Rider 6-5 B S|Jamal Mashburn 6-8 C C|DeMarcus Cousins 6-10 D D|David West 6-9 D D|Patrick Ewing 7-0 D A|Willis Reed 6-10 D C|Walt Frazier 6-4 B B|Bernard King 6-7 A A|John Starks 6-5 A A|Amar'e Stoudemire 6-10 B S|Stephon Marbury 6-2 S B|Raymond Felton 6-1 B D|Shawn Kemp 6-10 B S|Spencer Haywood 6-8 B A|Rashard Lewis 6-10 C C|Penny Hardaway 6-7 A A|Nick Anderson 6-6 B B|Hedo Turkoglu 6-10 D D|Charles Barkley 6-6 B S|Maurice Cheeks 6-1 A C|Chris Webber 6-10 C A|Andre Iguodala 6-6 A S|Kevin Johnson 6-1 S A|Dan Majerle 6-6 B A|Walter Davis 6-6 A B|Shawn Marion 6-7 S S|Eric Bledsoe 6-1 S A|Bill Walton 6-11 D B|Terry Porter 6-3 B C|LaMarcus Aldridge 6-11 D C|Brandon Roy 6-6 B B|Rasheed Wallace 6-11 C B|Mitch Richmond 6-5 B B|Tiny Archibald 6-1 S C|Peja Stojakovic 6-9 D D|Tyreke Evans 6-6 B B|David Robinson 7-1 B S|George Gervin 6-7 B B|Sean Elliott 6-8 B B|Tim Duncan 6-11 D B|Tony Parker 6-2 S D|Manu Ginobili 6-6 A B|Damon Stoudamire 5-10 A C|Chris Bosh 6-11 C B|Donyell Marshall 6-9 C C|Karl Malone 6-9 C B|John Stockton 6-1 B D|Adrian Dantley 6-5 C C|Carlos Boozer 6-9 D C|Andrei Kirilenko 6-9 B A|Wes Unseld 6-7 F D|Elvin Hayes 6-9 C B|Earl Monroe 6-3 A C|Gheorghe Muresan 7-7 F F|John Wall 6-3 S S|Larry Hughes 6-5 A B|Caron Butler 6-7 C C|LeBron James 6-9 A S|Ja Morant 6-2 S S|De'Aaron Fox 6-3 S A|Anthony Edwards 6-4 A S|Zach LaVine 6-5 A S|Zion Williamson 6-6 A S|Giannis Antetokounmpo 6-11 A S|Victor Wembanyama 7-4 B S|Russell Westbrook 6-4 S S|Stephen Curry 6-2 B D|Kyrie Irving 6-2 A C|Luka Doncic 6-8 D D|Nikola Jokic 6-11 F F|James Harden 6-5 C D|Chris Paul 6-0 A D|Trae Young 6-2 A D|Tyrese Maxey 6-2 S B|Shai Gilgeous-Alexander 6-6 A B|Kevin Durant 6-11 B B|Amen Thompson 6-7 S S|Ausar Thompson 6-7 S S|Jaylen Brown 6-6 A S|Donovan Mitchell 6-3 A S|Aaron Gordon 6-8 B S|Kawhi Leonard 6-6 C B|Draymond Green 6-6 C D|Rudy Gobert 7-1 F B|Joel Embiid 7-0 D C|Tyrese Haliburton 6-5 A C|Jalen Green 6-4 S S|Shaedon Sharpe 6-5 A S|Derrick Jones 6-6 B S|Cooper Flagg 6-9 B A|AJ Dybantsa 6-9 A S|Darryn Peterson 6-5 A A|VJ Edgecombe 6-4 A S|Damian Lillard 6-2 A B|DeAndre Jordan 6-11 C S|Jamal Crawford 6-5 A C|Nate Robinson 5-9 S S|Jeremy Lin 6-3 B C|Klay Thompson 6-5 C D|Jimmy Butler 6-6 C B|Paul George 6-8 B A|Jrue Holiday 6-4 B B|Jalen Brunson 6-2 C F|Kyle Lowry 6-0 C D|Domantas Sabonis 6-10 D D|Karl-Anthony Towns 7-0 D C|Andre Drummond 6-11 D A|Marcus Smart 6-3 C C|Alex Caruso 6-5 B A""".split('|'):
    n, h, sp, bo = l.rsplit(' ', 3); BODY[key(n)] = (int(h.split('-')[0]) * 12 + int(h.split('-')[1]), sp, bo)
NOW_LEGS = {key(n): v.split() for n, v in {"LeBron James": "C B", "Russell Westbrook": "B B", "James Harden": "D D", "Jimmy Butler": "D C", "Paul George": "C C", "Kawhi Leonard": "D C", "Klay Thompson": "D D", "Draymond Green": "D D", "Kevin Durant": "C C", "Kyle Lowry": "F F", "Andre Drummond": "F C", "Rudy Gobert": "F C"}.items()}   # what is left this season
# height and weight for football players from before the player file starts
NFL_BODY = {key(a): (b, c) for a, b, c in [('Bart Starr', 73, 197), ('Bobby Layne', 73, 201), ('Dick Butkus', 75, 245), ('Don Hutson', 73, 183), ('Herb Adderley', 72, 205), ('Jim Brown', 74, 232), ('Jim Taylor', 72, 214), ('Johnny Unitas', 73, 194), ('Lance Alworth', 72, 184), ('Larry Wilson', 72, 190), ('Mike Ditka', 75, 228), ('Night Train Lane', 73, 194), ('Otto Graham', 73, 196), ('Sammy Baugh', 74, 182), ('Sid Luckman', 72, 197)]}
TE_OLD = {key(n) for n in ('Kellen Winslow', 'Ozzie Newsome', 'Shannon Sharpe', 'Mike Ditka', 'Ben Coates')}
LB_OLD = {key(n) for n in ('Harry Carson', 'Dick Butkus', 'Mike Singletary', 'Jack Lambert', 'Junior Seau', 'Clay Matthews Sr.')}
BLOCK = {key(n): v for n, v in [('Rob Gronkowski', 'S'), ('George Kittle', 'S'), ('Travis Kelce', 'C'), ('Jason Witten', 'A'), ('Antonio Gates', 'C'), ('Tony Gonzalez', 'B'), ('Kellen Winslow', 'C'), ('Ozzie Newsome', 'B'), ('Shannon Sharpe', 'C'), ('Mike Ditka', 'S'), ('Ben Coates', 'A'), ('Sam LaPorta', 'B'), ('Trey McBride', 'B'), ('Brock Bowers', 'C'), ('Mark Andrews', 'C'), ('Tyler Warren', 'B')]}
DIV = {'nba': {'Atlantic': 'BOS BKN NYK PHI TOR', 'Central': 'CHI CLE DET IND MIL', 'Southeast': 'ATL CHA MIA ORL WAS', 'Northwest': 'DEN MIN OKC POR UTA', 'Pacific': 'GSW LAC LAL PHX SAC', 'Southwest': 'DAL HOU MEM NOP SAS'}, 'nfl': {'AFC East': 'BUF MIA NE NYJ', 'AFC North': 'BAL CIN CLE PIT', 'AFC South': 'HOU IND JAX TEN', 'AFC West': 'DEN KC LV LAC', 'NFC East': 'DAL NYG PHI WAS', 'NFC North': 'CHI DET GB MIN', 'NFC South': 'ATL CAR NO TB', 'NFC West': 'ARI LA SF SEA'}}
# all-time lists, for players whose careers are over or began before the open data does. Everyone else is added up from the box scores
RECORDS = {
 'pts': 'Kareem Abdul-Jabbar 38387|Karl Malone 36928|Kobe Bryant 33643|Michael Jordan 32292|Dirk Nowitzki 31560|Wilt Chamberlain 31419|Shaquille O\'Neal 28596|Carmelo Anthony 28289|Moses Malone 27409|Elvin Hayes 27313|Hakeem Olajuwon 26946|Oscar Robertson 26710|Dominique Wilkins 26668|Tim Duncan 26496|Paul Pierce 26397|John Havlicek 26395|Kevin Garnett 26071|Alex English 25613|Reggie Miller 25279|Jerry West 25192|Patrick Ewing 24815|Ray Allen 24505|Allen Iverson 24368|Charles Barkley 23757',
 'reb': 'Wilt Chamberlain 23924|Bill Russell 21620|Kareem Abdul-Jabbar 17440|Elvin Hayes 16279|Moses Malone 16212|Tim Duncan 15091|Karl Malone 14968|Robert Parish 14715|Kevin Garnett 14662|Dwight Howard 14627|Nate Thurmond 14464|Walt Bellamy 14241|Wes Unseld 13769|Hakeem Olajuwon 13748|Shaquille O\'Neal 13099',
 'ast': 'John Stockton 15806|Jason Kidd 12091|Steve Nash 10335|Mark Jackson 10334|Magic Johnson 10141|Oscar Robertson 9887|Isiah Thomas 9061|Gary Payton 8966|Andre Miller 8524',
 'QByds': 'Tom Brady 89214|Drew Brees 80358|Peyton Manning 71940|Brett Favre 71838|Ben Roethlisberger 64088|Matt Ryan 62792|Dan Marino 61361|Eli Manning 57023|John Elway 51475|Warren Moon 49325|Fran Tarkenton 47003',
 'QBtd': 'Tom Brady 649|Drew Brees 571|Peyton Manning 539|Brett Favre 508|Dan Marino 420|Ben Roethlisberger 418|Matt Ryan 381|Eli Manning 366|Fran Tarkenton 342|John Elway 300',
 'RBrush': 'Emmitt Smith 18355|Walter Payton 16726|Frank Gore 16000|Barry Sanders 15269|Adrian Peterson 14918|Curtis Martin 14101|LaDainian Tomlinson 13684|Jerome Bettis 13662|Eric Dickerson 13259|Tony Dorsett 12739|Jim Brown 12312|Marshall Faulk 12279|Edgerrin James 12246|Marcus Allen 12243|Franco Harris 12120',
 'WRyds': 'Jerry Rice 22895|Larry Fitzgerald 17492|Terrell Owens 15934|Randy Moss 15292|Isaac Bruce 15208|Tony Gonzalez 15127|Tim Brown 14934|Steve Smith 14731|Marvin Harrison 14580|Reggie Wayne 14345|Andre Johnson 14185|James Lofton 14004|Cris Carter 13899',
 'WRtd': 'Jerry Rice 197|Randy Moss 156|Terrell Owens 153|Cris Carter 130|Marvin Harrison 128|Larry Fitzgerald 121|Antonio Gates 116|Tony Gonzalez 111|Tim Brown 100|Steve Largent 100',
 'EDsacks': 'Bruce Smith 200|Reggie White 198|Kevin Greene 160|Julius Peppers 159.5|Chris Doleman 150.5|Michael Strahan 141.5|Jason Taylor 139.5|Terrell Suggs 139|DeMarcus Ware 138.5|Richard Dent 137.5|John Randle 137.5|Jared Allen 136|Lawrence Taylor 132.5',
 'DBint': 'Paul Krause 81|Emlen Tunnell 79|Rod Woodson 71|Night Train Lane 68|Charles Woodson 65|Ken Riley 65|Ed Reed 64|Ronnie Lott 63|Darren Sharper 63|Dick LeBeau 62|Emmitt Thomas 58|Mel Blount 57|Deion Sanders 53',
 'LBtkl': ''}
EAST = 'ATL BOS BKN CHA CHI CLE DET IND MIA MIL NYK ORL PHI TOR WAS'.split()
AFC = 'BAL BUF CIN CLE DEN HOU IND JAX KC LV LAC MIA NE NYJ PIT TEN'.split()
if __name__ == '__main__':
    for k, v in list(NBA_NOW.items()) + list(NFL_NOW.items()):
        if not re.fullmatch('[SABCDF.]{8}', v): print('now', k, v)
    for n, t in (('NBA', NBA), ('QB', QB), ('RB', RB), ('WR', WR), ('ED', ED), ('DB', DB)):
        for k, v in t.items():
            if not re.fullmatch('[SABCDF.]{8}', v): print(n, k, v, len(v))
    for l in NBA_OLD + NFL_OLD:
        if not re.fullmatch('[SABCDF]{8}', l[4]): print(l, len(l[4]))
