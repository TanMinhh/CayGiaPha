import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, Button, StyleSheet, ScrollView, TouchableOpacity, Modal, Alert } from 'react-native';
import { Stack } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

const FamilyNode = ({ node, onAddChild, onEditNode, onOpenDetails, onDeleteNode, isLast }) => {
  const [childName, setChildName] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(node.name);

  const confirmDelete = () => {
    Alert.alert(
      "Xác nhận xóa",
      `Bạn có chắc chắn muốn xóa ${node.name} và toàn bộ thế hệ con cháu của người này?`,
      [
        { text: "HỦY", style: "cancel" },
        { text: "XÓA", onPress: () => onDeleteNode(node.id), style: "destructive" }
      ]
    );
  };

  return (
    <View style={styles.nodeWrapper}>
      <View style={[styles.verticalLine, isLast && styles.verticalLineLast]} />
      <View style={styles.horizontalLine} />
      <View style={styles.nodeCard}>
        
        {isEditing ? (
          <View style={styles.headerRow}>
            <TextInput
              style={styles.editInput}
              value={editName}
              onChangeText={setEditName}
            />
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => {
                onEditNode(node.id, editName);
                setIsEditing(false);
              }}
            >
              <Text style={styles.actionBtnText}>LƯU</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: '#9e9e9e' }]}
              onPress={() => {
                setIsEditing(false);
                setEditName(node.name);
              }}
            >
              <Text style={styles.actionBtnText}>HỦY</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.headerRow}>
            <TouchableOpacity style={{ flex: 1 }} onPress={() => onOpenDetails(node)}>
              <Text style={styles.nodeText}>{node.name}</Text>
            </TouchableOpacity>
            <View style={styles.actionButtonsGroup}>
              <TouchableOpacity style={styles.editBtn} onPress={() => setIsEditing(true)}>
                <Text style={styles.editBtnText}>SỬA</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.deleteBtn} onPress={confirmDelete}>
                <Text style={styles.deleteBtnText}>XÓA</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            value={childName}
            onChangeText={setChildName}
            placeholder="Tên thế hệ tiếp theo"
          />
          <Button
            title="THÊM"
            onPress={() => {
              onAddChild(node.id, childName);
              setChildName('');
            }}
          />
        </View>
      </View>
      {node.children && node.children.length > 0 && (
        <View style={styles.childrenContainer}>
          {node.children.map((child, index) => (
            <FamilyNode
              key={child.id}
              node={child}
              onAddChild={onAddChild}
              onEditNode={onEditNode}
              onOpenDetails={onOpenDetails}
              onDeleteNode={onDeleteNode}
              isLast={index === node.children.length - 1}
            />
          ))}
        </View>
      )}
    </View>
  );
};

export default function App() {
  const [tree, setTree] = useState({ id: 'root', ongTo: '', baTo: '', children: [] });
  const [ongToInput, setOngToInput] = useState('');
  const [baToInput, setBaToInput] = useState('');
  const [rootChildName, setRootChildName] = useState('');
  
  const [selectedNode, setSelectedNode] = useState(null);
  const [detailsForm, setDetailsForm] = useState({ husbandName: '', wifeName: '', husbandDob: '', wifeDob: '', phone: '' });

  const [relModalVisible, setRelModalVisible] = useState(false);
  const [person1, setPerson1] = useState('');
  const [person2, setPerson2] = useState('');
  const [relResult, setRelResult] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const savedTree = await AsyncStorage.getItem('familyTreeData');
      if (savedTree) {
        const parsedData = JSON.parse(savedTree);
        setTree(parsedData);
        setOngToInput(parsedData.ongTo);
        setBaToInput(parsedData.baTo);
      }
    } catch (error) {}
  };

  const saveData = async (newTree) => {
    try {
      await AsyncStorage.setItem('familyTreeData', JSON.stringify(newTree));
    } catch (error) {}
  };

  const updateRootParents = (ong, ba) => {
    const newTree = { ...tree, ongTo: ong, baTo: ba };
    setTree(newTree);
    saveData(newTree);
  };

  const addChildToNode = (parentId, childName, currentNode) => {
    if (currentNode.id === parentId) {
      return {
        ...currentNode,
        children: [...(currentNode.children || []), { id: Date.now().toString(), name: childName, children: [] }]
      };
    }
    if (currentNode.children) {
      return {
        ...currentNode,
        children: currentNode.children.map(child => addChildToNode(parentId, childName, child))
      };
    }
    return currentNode;
  };

  const handleAddChild = (parentId, childName) => {
    if (!childName.trim()) return;
    const newTree = addChildToNode(parentId, childName, tree);
    setTree(newTree);
    saveData(newTree);
  };

  const editNodeNameInTree = (nodeId, newName, currentNode) => {
    if (currentNode.id === nodeId) {
      return { ...currentNode, name: newName };
    }
    if (currentNode.children) {
      return {
        ...currentNode,
        children: currentNode.children.map(child => editNodeNameInTree(nodeId, newName, child))
      };
    }
    return currentNode;
  };

  const handleEditNode = (nodeId, newName) => {
    if (!newName.trim()) return;
    const newTree = editNodeNameInTree(nodeId, newName, tree);
    setTree(newTree);
    saveData(newTree);
  };

  const deleteNodeFromTree = (nodeId, currentNode) => {
    if (!currentNode.children) return currentNode;
    
    const updatedChildren = currentNode.children.filter(child => child.id !== nodeId);
    
    return {
      ...currentNode,
      children: updatedChildren.map(child => deleteNodeFromTree(nodeId, child))
    };
  };

  const handleDeleteNode = (nodeId) => {
    const newTree = deleteNodeFromTree(nodeId, tree);
    setTree(newTree);
    saveData(newTree);
  };

  const handleOpenDetails = (node) => {
    setSelectedNode(node);
    setDetailsForm({
      husbandName: node.husbandName || '',
      wifeName: node.wifeName || '',
      husbandDob: node.husbandDob || '',
      wifeDob: node.wifeDob || '',
      phone: node.phone || ''
    });
  };

  const updateNodeDetailsInTree = (nodeId, details, currentNode) => {
    if (currentNode.id === nodeId) {
      return { ...currentNode, ...details };
    }
    if (currentNode.children) {
      return {
        ...currentNode,
        children: currentNode.children.map(child => updateNodeDetailsInTree(nodeId, details, child))
      };
    }
    return currentNode;
  };

  const handleSaveDetails = () => {
    if (selectedNode) {
      const newTree = updateNodeDetailsInTree(selectedNode.id, detailsForm, tree);
      setTree(newTree);
      saveData(newTree);
      setSelectedNode(null);
    }
  };

  const findPath = (node, targetName, path = []) => {
    const currentPath = [...path, node];
    if (node.id === 'root') {
      if ((node.ongTo && node.ongTo.toLowerCase() === targetName.toLowerCase()) ||
          (node.baTo && node.baTo.toLowerCase() === targetName.toLowerCase())) {
        return currentPath;
      }
    } else {
      if (node.name.toLowerCase() === targetName.toLowerCase()) {
        return currentPath;
      }
    }
    if (node.children) {
      for (let child of node.children) {
        const found = findPath(child, targetName, currentPath);
        if (found) return found;
      }
    }
    return null;
  };

  const calculateRelationship = () => {
    if (!person1.trim() || !person2.trim()) {
      setRelResult('Vui lòng nhập đầy đủ tên 2 người');
      return;
    }
    const path1 = findPath(tree, person1.trim());
    const path2 = findPath(tree, person2.trim());

    if (!path1 || !path2) {
      setRelResult('Không tìm thấy tên trong gia phả (kiểm tra lại chính tả)');
      return;
    }

    if (path1[path1.length - 1].id === path2[path2.length - 1].id) {
      setRelResult(`${person1} và ${person2} là cùng một người`);
      return;
    }

    const gen1 = path1.length;
    const gen2 = path2.length;
    const diff = gen1 - gen2;

    let lcaIndex = 0;
    while (lcaIndex < path1.length && lcaIndex < path2.length && path1[lcaIndex].id === path2[lcaIndex].id) {
      lcaIndex++;
    }
    lcaIndex--;

    const dist1 = path1.length - 1 - lcaIndex;
    const dist2 = path2.length - 1 - lcaIndex;

    if (lcaIndex === path1.length - 1) {
      if (diff === -1) setRelResult(`${person1} là Cha/Mẹ của ${person2}`);
      else if (diff === -2) setRelResult(`${person1} là Ông/Bà của ${person2}`);
      else setRelResult(`${person1} là Tổ Tiên của ${person2}`);
    } else if (lcaIndex === path2.length - 1) {
      if (diff === 1) setRelResult(`${person1} là Con của ${person2}`);
      else if (diff === 2) setRelResult(`${person1} là Cháu của ${person2}`);
      else setRelResult(`${person1} là Hậu Duệ của ${person2}`);
    } else {
      if (diff === 0) {
        if (dist1 === 1) setRelResult(`${person1} và ${person2} là Anh/Chị/Em ruột`);
        else setRelResult(`${person1} và ${person2} là Anh/Chị/Em họ`);
      } else if (diff === -1) {
        if (dist1 === 1) setRelResult(`${person1} thuộc thế hệ Cô/Dì/Chú/Bác ruột của ${person2}`);
        else setRelResult(`${person1} thuộc thế hệ Cô/Dì/Chú/Bác họ của ${person2}`);
      } else if (diff === 1) {
        if (dist2 === 1) setRelResult(`${person1} là Cháu ruột của ${person2}`);
        else setRelResult(`${person1} là Cháu họ của ${person2}`);
      } else if (diff < -1) {
        setRelResult(`${person1} là bậc Ông/Bà họ của ${person2}`);
      } else {
        setRelResult(`${person1} là bậc Cháu/Chắt họ của ${person2}`);
      }
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#f0f2f5' }}>
      <Stack.Screen options={{ headerShown: false }} />
      
      <View style={styles.headerContainer}>
        <Text style={styles.title}>Quản Lý Gia Phả</Text>
        <TouchableOpacity
          style={styles.calcRelBtn}
          onPress={() => {
            setPerson1('');
            setPerson2('');
            setRelResult('');
            setRelModalVisible(true);
          }}
        >
          <Text style={styles.calcRelBtnText}>TÍNH QUAN HỆ</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.rootCard}>
          <View style={styles.parentRow}>
            <View style={styles.parentInputWrapper}>
              <Text style={styles.label}>Ông Tổ</Text>
              <TextInput
                style={styles.parentInput}
                value={ongToInput}
                onChangeText={(text) => {
                  setOngToInput(text);
                  updateRootParents(text, baToInput);
                }}
                placeholder="Nhập tên"
              />
            </View>
            <View style={styles.parentInputWrapper}>
              <Text style={styles.label}>Bà Tổ</Text>
              <TextInput
                style={styles.parentInput}
                value={baToInput}
                onChangeText={(text) => {
                  setBaToInput(text);
                  updateRootParents(ongToInput, text);
                }}
                placeholder="Nhập tên"
              />
            </View>
          </View>

          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              value={rootChildName}
              onChangeText={setRootChildName}
              placeholder="Tên người con đầu tiên"
            />
            <Button
              title="THÊM"
              onPress={() => {
                handleAddChild('root', rootChildName);
                setRootChildName('');
              }}
            />
          </View>
        </View>

        {tree.children && tree.children.length > 0 && (
          <View style={styles.treeContainer}>
            {tree.children.map((child, index) => (
              <FamilyNode
                key={child.id}
                node={child}
                onAddChild={handleAddChild}
                onEditNode={handleEditNode}
                onOpenDetails={handleOpenDetails}
                onDeleteNode={handleDeleteNode}
                isLast={index === tree.children.length - 1}
              />
            ))}
          </View>
        )}
      </ScrollView>

      <Modal visible={relModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Tính Toán Quan Hệ</Text>
            
            <Text style={styles.modalLabel}>Người thứ nhất</Text>
            <TextInput
              style={styles.modalInput}
              value={person1}
              onChangeText={setPerson1}
              placeholder="Nhập chính xác tên"
            />

            <Text style={styles.modalLabel}>Người thứ hai</Text>
            <TextInput
              style={styles.modalInput}
              value={person2}
              onChangeText={setPerson2}
              placeholder="Nhập chính xác tên"
            />

            {relResult ? (
              <View style={styles.resultBox}>
                <Text style={styles.resultText}>{relResult}</Text>
              </View>
            ) : null}

            <View style={styles.modalButtons}>
              <View style={styles.modalBtnWrapper}>
                <Button title="ĐÓNG" color="#9e9e9e" onPress={() => setRelModalVisible(false)} />
              </View>
              <View style={styles.modalBtnWrapper}>
                <Button title="KIỂM TRA" onPress={calculateRelationship} color="#4CAF50" />
              </View>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={!!selectedNode} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Thông tin chi tiết</Text>
            
            <Text style={styles.modalLabel}>Họ tên chồng</Text>
            <TextInput
              style={styles.modalInput}
              value={detailsForm.husbandName}
              onChangeText={(t) => setDetailsForm({...detailsForm, husbandName: t})}
            />

            <Text style={styles.modalLabel}>Ngày tháng năm sinh chồng</Text>
            <TextInput
              style={styles.modalInput}
              value={detailsForm.husbandDob}
              onChangeText={(t) => setDetailsForm({...detailsForm, husbandDob: t})}
            />

            <Text style={styles.modalLabel}>Họ tên vợ</Text>
            <TextInput
              style={styles.modalInput}
              value={detailsForm.wifeName}
              onChangeText={(t) => setDetailsForm({...detailsForm, wifeName: t})}
            />

            <Text style={styles.modalLabel}>Ngày tháng năm sinh vợ</Text>
            <TextInput
              style={styles.modalInput}
              value={detailsForm.wifeDob}
              onChangeText={(t) => setDetailsForm({...detailsForm, wifeDob: t})}
            />

            <Text style={styles.modalLabel}>Số điện thoại liên lạc</Text>
            <TextInput
              style={styles.modalInput}
              value={detailsForm.phone}
              keyboardType="phone-pad"
              onChangeText={(t) => setDetailsForm({...detailsForm, phone: t})}
            />

            <View style={styles.modalButtons}>
              <View style={styles.modalBtnWrapper}>
                <Button title="ĐÓNG" color="#9e9e9e" onPress={() => setSelectedNode(null)} />
              </View>
              <View style={styles.modalBtnWrapper}>
                <Button title="LƯU" onPress={handleSaveDetails} />
              </View>
            </View>
          </View>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingTop: 50,
    paddingBottom: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderColor: '#e4e6eb'
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1a1a1a'
  },
  calcRelBtn: {
    backgroundColor: '#4CAF50',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6
  },
  calcRelBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold'
  },
  scrollContent: {
    padding: 10,
    paddingBottom: 100
  },
  rootCard: {
    backgroundColor: '#ffffff',
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e4e6eb',
    elevation: 2,
    zIndex: 2,
    marginTop: 10
  },
  parentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15
  },
  parentInputWrapper: {
    flex: 1,
    marginHorizontal: 5
  },
  label: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#65676b'
  },
  parentInput: {
    borderWidth: 1,
    borderColor: '#ced0d4',
    padding: 8,
    borderRadius: 6,
    backgroundColor: '#f5f6f7'
  },
  treeContainer: {
    marginLeft: 5,
    paddingBottom: 20
  },
  nodeWrapper: {
    position: 'relative',
    paddingLeft: 15,
    paddingTop: 15
  },
  verticalLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: 2,
    backgroundColor: '#2196F3'
  },
  verticalLineLast: {
    bottom: 'auto',
    height: 36
  },
  horizontalLine: {
    position: 'absolute',
    top: 35,
    left: 0,
    width: 20,
    height: 2,
    backgroundColor: '#2196F3'
  },
  nodeCard: {
    backgroundColor: '#ffffff',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e4e6eb',
    elevation: 1
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10
  },
  nodeText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2196F3'
  },
  actionButtonsGroup: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  editBtn: {
    backgroundColor: '#e4e6eb',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 4,
    marginRight: 5
  },
  editBtnText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#4b4f56'
  },
  deleteBtn: {
    backgroundColor: '#ff4d4f',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 4
  },
  deleteBtnText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#fff'
  },
  editInput: {
    borderWidth: 1,
    borderColor: '#2196F3',
    padding: 4,
    marginRight: 8,
    flex: 1,
    borderRadius: 4,
    backgroundColor: '#fff'
  },
  actionBtn: {
    backgroundColor: '#2196F3',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 4,
    marginLeft: 5
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#fff'
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  input: {
    borderWidth: 1,
    borderColor: '#ced0d4',
    padding: 8,
    marginRight: 8,
    flex: 1,
    borderRadius: 6,
    backgroundColor: '#ffffff'
  },
  childrenContainer: {
    marginLeft: 5
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  modalContent: {
    backgroundColor: '#fff',
    width: '100%',
    padding: 20,
    borderRadius: 8,
    elevation: 5
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center'
  },
  modalLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#65676b',
    marginBottom: 4,
    marginTop: 8
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#ced0d4',
    padding: 8,
    borderRadius: 6,
    backgroundColor: '#f5f6f7'
  },
  resultBox: {
    marginTop: 15,
    padding: 10,
    backgroundColor: '#e8f5e9',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#4CAF50'
  },
  resultText: {
    color: '#2e7d32',
    fontWeight: 'bold',
    textAlign: 'center'
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 20
  },
  modalBtnWrapper: {
    marginLeft: 10,
    minWidth: 80
  }
});