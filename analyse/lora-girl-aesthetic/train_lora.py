import asyncio, chz
from tinker_cookbook.supervised import train
from tinker_cookbook.supervised.data import FromConversationFileBuilder
from tinker_cookbook.supervised.types import ChatDatasetBuilderCommonConfig
from tinker_cookbook.renderers import TrainOnWhat
MODEL="moonshotai/Kimi-K2.6"; R="kimi_k26_disable_thinking"
common=ChatDatasetBuilderCommonConfig(model_name_for_tokenizer=MODEL,renderer_name=R,max_length=8192,batch_size=16,train_on_what=TrainOnWhat.LAST_ASSISTANT_MESSAGE)
cfg=train.Config(log_path="/tmp/claude-0/s/206713954931/scratchpad/lora/run1",model_name=MODEL,renderer_name=R,
  dataset_builder=FromConversationFileBuilder(common_config=common,file_path="/tmp/claude-0/s/206713954931/scratchpad/lora/train.jsonl"),
  learning_rate=2e-4,lr_schedule="linear",num_epochs=3,lora_rank=32,save_every=24,eval_every=0,session_name="girl-aesthetic-slides-lora",recipe_name="girl_aesthetic_slides")
asyncio.run(train.main(cfg))
