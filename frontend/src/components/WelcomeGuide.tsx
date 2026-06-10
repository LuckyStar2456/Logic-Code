import React, { useState } from 'react';
import styled from 'styled-components';
import { BookOpen, Code, Cpu, FileText, Settings, Rocket, ChevronRight, ChevronLeft, X, CheckCircle, Lightbulb } from 'lucide-react';

const Overlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  padding: 20px;
`;

const GuideContainer = styled.div`
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
  border-radius: 20px;
  width: 100%;
  max-width: 800px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.1);
  position: relative;
`;

const Header = styled.div`
  padding: 30px 40px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  text-align: center;
`;

const Title = styled.h1`
  font-size: 28px;
  color: #fff;
  margin: 0 0 10px 0;
  font-weight: 700;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
`;

const Subtitle = styled.p`
  font-size: 16px;
  color: rgba(255, 255, 255, 0.7);
  margin: 0;
`;

const CloseButton = styled.button`
  position: absolute;
  top: 20px;
  right: 20px;
  background: rgba(255, 255, 255, 0.1);
  border: none;
  color: rgba(255, 255, 255, 0.7);
  width: 36px;
  height: 36px;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s;
  z-index: 10;

  &:hover {
    background: rgba(255, 255, 255, 0.2);
    color: #fff;
  }
`;

const ProgressBar = styled.div`
  display: flex;
  justify-content: center;
  gap: 12px;
  padding: 20px 40px;
  background: rgba(0, 0, 0, 0.2);
`;

const ProgressDot = styled.div<{ $active: boolean; $completed: boolean }>`
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: ${props => 
    props.$completed ? '#4ade80' : 
    props.$active ? '#667eea' : 
    'rgba(255, 255, 255, 0.2)'};
  transition: all 0.3s;
  cursor: pointer;

  &:hover {
    transform: scale(1.3);
  }
`;

const Content = styled.div`
  padding: 40px;
`;

const StepTitle = styled.h2`
  font-size: 24px;
  color: #fff;
  margin: 0 0 20px 0;
  display: flex;
  align-items: center;
  gap: 12px;
`;

const StepDescription = styled.p`
  font-size: 16px;
  color: rgba(255, 255, 255, 0.8);
  line-height: 1.8;
  margin: 0 0 30px 0;
`;

const FeatureGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
  margin: 30px 0;
`;

const FeatureCard = styled.div`
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  padding: 24px;
  transition: all 0.3s;
  cursor: pointer;

  &:hover {
    background: rgba(255, 255, 255, 0.08);
    transform: translateY(-4px);
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.3);
  }
`;

const FeatureIcon = styled.div`
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 16px;
  color: #fff;
`;

const FeatureTitle = styled.h3`
  font-size: 18px;
  color: #fff;
  margin: 0 0 8px 0;
`;

const FeatureDesc = styled.p`
  font-size: 14px;
  color: rgba(255, 255, 255, 0.6);
  margin: 0;
  line-height: 1.6;
`;

const StepList = styled.div`
  background: rgba(255, 255, 255, 0.03);
  border-radius: 12px;
  padding: 30px;
  margin: 20px 0;
`;

const StepItem = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 24px;
  padding-bottom: 24px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);

  &:last-child {
    margin-bottom: 0;
    padding-bottom: 0;
    border-bottom: none;
  }
`;

const StepNumber = styled.div`
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 14px;
  flex-shrink: 0;
`;

const StepContent = styled.div`
  flex: 1;
`;

const StepItemTitle = styled.h4`
  font-size: 16px;
  color: #fff;
  margin: 0 0 6px 0;
`;

const StepItemDesc = styled.p`
  font-size: 14px;
  color: rgba(255, 255, 255, 0.6);
  margin: 0;
  line-height: 1.6;
`;

const Navigation = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 40px;
  background: rgba(0, 0, 0, 0.2);
  border-top: 1px solid rgba(255, 255, 255, 0.1);
`;

const NavButton = styled.button<{ $primary?: boolean }>`
  padding: 12px 24px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  display: flex;
  align-items: center;
  gap: 8px;
  background: ${props => props.$primary ? 
    'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 
    'rgba(255, 255, 255, 0.1)'};
  border: none;
  color: #fff;

  &:hover {
    transform: translateY(-2px);
    box-shadow: ${props => props.$primary ? 
      '0 4px 12px rgba(102, 126, 234, 0.4)' : 
      '0 4px 12px rgba(255, 255, 255, 0.1)'};
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none;
  }
`;

const TipBox = styled.div`
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.2) 0%, rgba(118, 75, 162, 0.2) 100%);
  border-left: 4px solid #667eea;
  border-radius: 8px;
  padding: 20px;
  margin: 20px 0;
  display: flex;
  gap: 12px;
`;

const TipContent = styled.div`
  flex: 1;
`;

const TipTitle = styled.h4`
  font-size: 16px;
  color: #fff;
  margin: 0 0 8px 0;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const TipText = styled.p`
  font-size: 14px;
  color: rgba(255, 255, 255, 0.8);
  margin: 0;
  line-height: 1.6;
`;

const ChecklistContainer = styled.div`
  background: rgba(255, 255, 255, 0.03);
  border-radius: 12px;
  padding: 30px;
`;

const ChecklistItem = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);

  &:last-child {
    border-bottom: none;
  }
`;

const ChecklistIcon = styled.div<{ $checked: boolean }>`
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 2px solid ${props => props.$checked ? '#4ade80' : 'rgba(255, 255, 255, 0.3)'};
  background: ${props => props.$checked ? '#4ade80' : 'transparent'};
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  transition: all 0.3s;
`;

const ChecklistText = styled.span`
  font-size: 15px;
  color: ${props => props as any}?.color || 'rgba(255, 255, 255, 0.8)';
  flex: 1;
`;

interface WelcomeGuideProps {
  onClose: () => void;
}

export const WelcomeGuide: React.FC<WelcomeGuideProps> = ({ onClose }) => {
  const [currentStep, setCurrentStep] = useState(0);
  
  const steps = [
    { 
      icon: BookOpen,
      title: '欢迎使用 Logic Code',
      description: '这是一个强大的 AI 代码逻辑化工具，可以将复杂的代码转换为易于理解的逻辑化文本'
    },
    {
      icon: Code,
      title: '核心功能一览',
      description: '让我们快速了解这个工具的主要能力'
    },
    {
      icon: Rocket,
      title: '快速开始',
      description: '只需几个简单步骤，你就能开始使用'
    },
    {
      icon: CheckCircle,
      title: '使用前检查清单',
      description: '确保你的环境已准备就绪'
    }
  ];

  const features = [
    {
      icon: Cpu,
      title: 'AI 智能分析',
      description: '基于大模型自动理解代码逻辑，生成清晰的逻辑化描述'
    },
    {
      icon: FileText,
      title: '双向同步',
      description: '代码与逻辑文本可以相互转换，保持同步更新'
    },
    {
      icon: BookOpen,
      title: '智能记忆',
      description: '自动记录项目上下文和对话历史，提供持续的学习能力'
    },
    {
      icon: Settings,
      title: '可扩展技能',
      description: '支持自定义技能和工具，满足各种特殊需求'
    }
  ];

  const quickStartSteps = [
    {
      title: '1. 选择项目文件夹',
      description: '在首页点击"选择项目"，选择你要处理的代码项目'
    },
    {
      title: '2. 进入 IDE 模式',
      description: '选择 IDE 模式，打开集成开发环境视图'
    },
    {
      title: '3. 浏览代码结构',
      description: '在左侧文件树中浏览项目结构，点击文件查看代码'
    },
    {
      title: '4. 生成逻辑化文本',
      description: '选择代码片段，点击"逻辑化"按钮，AI 将生成逻辑描述'
    },
    {
      title: '5. 编辑和保存',
      description: '在右侧编辑器中编辑逻辑文本，保存后自动同步回代码'
    }
  ];

  const checklists = [
    { text: '已安装 Python 3.11+', checked: true },
    { text: '已安装 Node.js 18+', checked: true },
    { text: '已配置 AI 模型 API Key', checked: false },
    { text: '已安装项目依赖', checked: true }
  ];

  const renderStep = () => {
    switch (currentStep) {
      case 0:
        return (
          <>
            <StepTitle>
              <BookOpen size={28} />
              {steps[0].title}
            </StepTitle>
            <StepDescription>{steps[0].description}</StepDescription>
            
            <FeatureGrid>
              {features.map((feature, index) => (
                <FeatureCard key={index}>
                  <FeatureIcon>
                    <feature.icon size={24} />
                  </FeatureIcon>
                  <FeatureTitle>{feature.title}</FeatureTitle>
                  <FeatureDesc>{feature.description}</FeatureDesc>
                </FeatureCard>
              ))}
            </FeatureGrid>

            <TipBox>
              <Lightbulb size={24} color="#667eea" />
              <TipContent>
                <TipTitle>💡 小提示</TipTitle>
                <TipText>
                  Logic Code 特别适合处理复杂项目、代码审查、知识传承等场景。它能帮助你快速理解任何代码的逻辑和意图。
                </TipText>
              </TipContent>
            </TipBox>
          </>
        );

      case 1:
        return (
          <>
            <StepTitle>
              <Code size={28} />
              {steps[1].title}
            </StepTitle>
            <StepDescription>{steps[1].description}</StepDescription>
            
            <StepList>
              {quickStartSteps.map((step, index) => (
                <StepItem key={index}>
                  <StepNumber>{index + 1}</StepNumber>
                  <StepContent>
                    <StepItemTitle>{step.title}</StepItemTitle>
                    <StepItemDesc>{step.description}</StepItemDesc>
                  </StepContent>
                </StepItem>
              ))}
            </StepList>
          </>
        );

      case 2:
        return (
          <>
            <StepTitle>
              <Rocket size={28} />
              {steps[2].title}
            </StepTitle>
            <StepDescription>{steps[2].description}</StepDescription>
            
            <FeatureGrid>
              <FeatureCard>
                <FeatureIcon>
                  <Code size={24} />
                </FeatureIcon>
                <FeatureTitle>IDE 模式</FeatureTitle>
                <FeatureDesc>完整的集成开发环境，适合深度代码分析和编辑</FeatureDesc>
              </FeatureCard>
              
              <FeatureCard>
                <FeatureIcon>
                  <FileText size={24} />
                </FeatureIcon>
                <FeatureTitle>TUI 模式</FeatureTitle>
                <FeatureDesc>命令行终端界面，在项目目录执行 `logic-code tui` 使用</FeatureDesc>
              </FeatureCard>
            </FeatureGrid>

            <TipBox>
              <Lightbulb size={24} color="#667eea" />
              <TipContent>
                <TipTitle>💡 TUI 模式说明</TipTitle>
                <TipText>
                  TUI 模式已从图形界面分离，需在目标项目目录的命令行中使用：<br/>
                  <code style={{background: 'rgba(0,0,0,0.3)', padding: '2px 6px', borderRadius: '4px', margin: '0 4px'}}>logic-code tui</code><br/>
                  支持的命令：<code style={{background: 'rgba(0,0,0,0.3)', padding: '2px 6px', borderRadius: '4px', margin: '0 4px'}}>--version</code>、<code style={{background: 'rgba(0,0,0,0.3)', padding: '2px 6px', borderRadius: '4px', margin: '0 4px'}}>run</code>、<code style={{background: 'rgba(0,0,0,0.3)', padding: '2px 6px', borderRadius: '4px', margin: '0 4px'}}>analyze</code>
                </TipText>
              </TipContent>
            </TipBox>
          </>
        );

      case 3:
        return (
          <>
            <StepTitle>
              <CheckCircle size={28} />
              {steps[3].title}
            </StepTitle>
            <StepDescription>{steps[3].description}</StepDescription>
            
            <ChecklistContainer>
              {checklists.map((item, index) => (
                <ChecklistItem key={index}>
                  <ChecklistIcon $checked={item.checked}>
                    {item.checked && <CheckCircle size={14} />}
                  </ChecklistIcon>
                  <ChecklistText>{item.text}</ChecklistText>
                </ChecklistItem>
              ))}
            </ChecklistContainer>

            <TipBox>
              <Lightbulb size={24} color="#667eea" />
              <TipContent>
                <TipTitle>⚠️ 配置 API Key</TipTitle>
                <TipText>
                  如果尚未配置 AI 模型，请在左侧菜单进入"设置"页面，点击"模型管理"添加你的 API Key。
                </TipText>
              </TipContent>
            </TipBox>
          </>
        );

      default:
        return null;
    }
  };

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      onClose();
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  return (
    <Overlay>
      <GuideContainer>
        <CloseButton onClick={onClose}>
          <X size={20} />
        </CloseButton>

        <Header>
          <Title>Logic Code</Title>
          <Subtitle>AI 代码逻辑化工具 - 新人指引</Subtitle>
        </Header>

        <ProgressBar>
          {steps.map((_, index) => (
            <ProgressDot
              key={index}
              $active={index === currentStep}
              $completed={index < currentStep}
              onClick={() => setCurrentStep(index)}
            />
          ))}
        </ProgressBar>

        <Content>
          {renderStep()}
        </Content>

        <Navigation>
          <NavButton onClick={handlePrevious} disabled={currentStep === 0}>
            <ChevronLeft size={18} />
            上一步
          </NavButton>
          
          <NavButton $primary onClick={handleNext}>
            {currentStep === steps.length - 1 ? '开始使用' : '下一步'}
            <ChevronRight size={18} />
          </NavButton>
        </Navigation>
      </GuideContainer>
    </Overlay>
  );
};
