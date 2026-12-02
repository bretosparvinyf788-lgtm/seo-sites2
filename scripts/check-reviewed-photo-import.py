import copy, importlib.util, pathlib, unittest
spec=importlib.util.spec_from_file_location('reviewed_import',pathlib.Path(__file__).with_name('import-reviewed-photos.py'))
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
a='/assets/reviewed/'+'a'*64+'.jpg';b='/assets/reviewed/'+'b'*64+'.jpg';c='/assets/reviewed/'+'c'*64+'.jpg'
class ImportPolicy(unittest.TestCase):
 def setUp(self):
  self.p={'id':'42','weidian':'7896574735','image':'https://kakobuymake.com/fallback.jpg','gallery':[],'styles':[],'qc':[]}
  self.s={'id':'7896574735','sourceAids':['42'],'image':b,'qc':[c,'https://unreviewed.example/qc.jpg']}
  self.g={'id':'7896574735','photoAuditApplied':True,'carousel':[b,'https://unreviewed.example/seller.jpg'],'styles':[{'image':a,'label':'Blue','attributeId':'7'},{'image':a,'label':'Duplicate'},{'image':'https://unreviewed.example/sku.jpg','label':'Unreviewed'}]}
 def test_roles_and_reviewed_references(self):
  m.apply_record(self.p,self.s,self.g);self.assertEqual(self.p['gallery'],[m.ORIGIN+b]);self.assertEqual(self.p['styles'],[{'image':m.ORIGIN+a,'name':'Blue','id':'7'}]);self.assertEqual(self.p['qc'],[m.ORIGIN+c]);self.assertEqual(self.p['image'],m.ORIGIN+b)
 def test_wrong_weidian_rejected_before_mutation(self):
  old=copy.deepcopy(self.p);self.g['id']='other'
  with self.assertRaises(ValueError):m.apply_record(self.p,self.s,self.g)
  self.assertEqual(self.p,old)
 def test_wrong_main_id_rejected(self):
  self.s['sourceAids']=['another']
  with self.assertRaises(ValueError):m.apply_record(self.p,self.s,self.g)
 def test_missing_audit_record_rejected(self):
  self.g['photoAuditApplied']=False
  with self.assertRaises(ValueError):m.apply_record(self.p,self.s,self.g)
 def test_qc_is_not_promoted_to_main_or_sku(self):
  self.s['image']=c;self.g['carousel']=[];self.g['styles']=[];old=self.p['image'];m.apply_record(self.p,self.s,self.g);self.assertEqual(self.p['image'],old);self.assertEqual(self.p['styles'],[])
 def test_existing_roles_preserved(self):
  self.p['gallery']=['https://known.example/original.jpg'];self.p['qc']=['https://known.example/qc.jpg'];m.apply_record(self.p,self.s,self.g);self.assertEqual(self.p['gallery'],['https://known.example/original.jpg']);self.assertEqual(self.p['qc'],['https://known.example/qc.jpg'])
if __name__=='__main__':unittest.main()
